# TaskFlow — Phase 4 Production Deployment Guide

*Production backend live on Azure Kubernetes Service (AKS) as of December 12, 2026.*

## 1. Neon PostgreSQL Setup
**Development**, **Isolated Integration-Testing**, and **Production** remain strictly separated across Neon branches:
1. **Development Branch (`ep-solitary-dust-bixx3pla`)**: Local development (`backend/.env`) and Docker Compose runtime checks.
2. **Isolated Integration-Testing Branch (`ep-fragrant-lake-biitwqnf`)**: `@ActiveProfiles("test")` / `TaskflowBackendApplicationTests`.
3. **Production Branch (`ep-wispy-heart-bihzet6t` / `-pooler`, expiration: Never)**:
   - Pooled URL (`SPRING_DATASOURCE_URL`) for HikariCP runtime queries (`?sslmode=require`).
   - Direct URL (`SPRING_FLYWAY_URL`) for Flyway migrations (`?sslmode=require`).
   - Note on schema-only Neon branches: if `users`/`tasks` exist with `0` rows in `flyway_schema_history`, verify schema/constraints/indexes match `V1`–`V3`, align `flyway_schema_history` non-destructively (without blindly enabling `baseline-on-migrate`), and validate `Successfully validated 3 migrations`.

## 2. Deployed Azure Container Registry & AKS Infrastructure (`eastasia`)
- **Subscription**: `Azure for Students` (`53ca60e6-5678-4cf9-a406-e9e6acfbc0ac`)
- **Resource Group**: `taskflow-rg`
- **ACR**: `taskflowkirusiganacr` (`taskflowkirusiganacr-a4gdbrhvf7fpc2gn.azurecr.io`, `Basic` SKU, `adminUserEnabled: false`)
- **Deployed Backend Image**: `taskflowkirusiganacr-a4gdbrhvf7fpc2gn.azurecr.io/taskflow-backend:11d0bb3` (index digest `sha256:1d59cc797527f5983c9dc261da0dfaf60b40fc38917edb80efa8e5043ad6497e`, compressed `138,466,227` bytes)
- **AKS Cluster (`taskflow-aks`)**:
  - Tier: `Free` (`$0.00/hr` control plane)
  - Kubernetes Version: `1.36.6`
  - Node Pool (`nodepool1`): `1 × Standard_D2as_v4` (`2 vCPUs`, `8 GiB RAM`, Ephemeral `32 GiB` OS disk on 50 GiB cache, cluster autoscaler disabled)
  - Identity: System-assigned Managed Identity (`AcrPull` attached to `taskflowkirusiganacr`)
  - Load Balancer: Azure `Standard` Load Balancer (`20.239.118.155` Ingress PIP + `20.24.113.187` outbound PIP)
- **Ingress & HTTPS**:
  - **Traefik v3.8.1** (`traefik` namespace, `type: LoadBalancer` with Azure DNS label `taskflow-kirusigan-api`) + **`cert-manager` v1.17.1** (`letsencrypt-prod` `ClusterIssuer` HTTP-01)
  - **Public Backend HTTPS URL**: `https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`
- **Kubernetes Workloads (`infra/k8s/`, `taskflow` namespace)**:
  - `Deployment`: `2` replicas, non-root `uid=100` (`spring`), `RollingUpdate` (`maxUnavailable: 0`, `maxSurge: 1`), `requests: 200m / 512Mi`, `limits: 500m / 1Gi`, `startupProbe` + `readinessProbe` + `livenessProbe` on `/health`
  - `ConfigMap`: `SPRING_PROFILES_ACTIVE=prod`, `PORT=8080`, `APP_COOKIE_SECURE=true`, `APP_COOKIE_SAME_SITE=Lax`, `FORWARD_HEADERS_STRATEGY=framework`
  - `Secret` (`taskflow-backend-secrets`, created via `--from-env-file=backend/.env.prod`, never committed)
  - `HorizontalPodAutoscaler`: `minReplicas: 2`, `maxReplicas: 4`, CPU target `75%`

## 3. Cost Controls & Cluster Stop/Start Commands
Estimated running cost (24/7): **~$4.18/day** (`~$29.23/week`, `~$126.92/month`).

```powershell
# Stop AKS compute outside evaluation/testing to save $3.17/day VM charges:
az aks stop --resource-group taskflow-rg --name taskflow-aks

# Restart AKS cluster when needed for demo or grading:
az aks start --resource-group taskflow-rg --name taskflow-aks
```

**Resources that continue billing while `taskflow-aks` is stopped**:
- `taskflowkirusiganacr` (`Basic` registry unit + storage): **`~$0.17/day` (`~$5.01/month`)**
- 2× Azure Standard Static Public IPs (`20.24.113.187`, `20.239.118.155`): **`~$0.24/day` (`~$7.30/month`)**
- Total fixed charges while cluster is stopped: **`~$0.41/day` (`~$12.31/month`)**. Node VM compute (`$0.132/hr`) stops completely.

## 4. GitHub Actions OIDC Deployment (`.github/workflows/backend-deploy-aks.yml`)
Configured Entra ID App Registration `taskflow-github-aks-cd` with federated trust for `repo:kirusigan03/zenone-labs-fullstack-task-kirusigan:ref:refs/heads/main` and least-privilege roles (`AcrPush` on `taskflowkirusiganacr`, `Azure Kubernetes Service Cluster User Role` on `taskflow-aks`).

To enable automated OIDC builds/rollouts from GitHub Actions, set in **GitHub Repository Settings → Secrets and variables → Actions**:
- **Secrets**:
  - `AZURE_CLIENT_ID`: `e2d86a5c-a4b6-423b-8b72-9eb43854da20`
  - `AZURE_TENANT_ID`: `aac0c564-6c5e-4b05-8dc3-408087f77f76`
  - `AZURE_SUBSCRIPTION_ID`: `53ca60e6-5678-4cf9-a406-e9e6acfbc0ac`
- **Variable**:
  - `AZURE_AKS_CD_ENABLED`: `true`

## 5. Next Step — Frontend Deployment on Netlify
- **Base Directory**: `frontend`
- **Build Command**: `npm run build`
- **Runtime Environment Variable**:
  - `BACKEND_URL=https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`
- After Netlify assigns its HTTPS origin, add it to `APP_CORS_ALLOWED_ORIGINS` in `infra/k8s/configmap.yaml` and run `kubectl apply -f infra/k8s/configmap.yaml`. Because `/api/[...path]/route.ts` proxies browser requests server-side from Netlify to Azure HTTPS, authentication cookies (`taskflow_token`, `XSRF-TOKEN`) remain first-party to the Netlify domain with `SameSite=Lax` and `Secure=true`.
