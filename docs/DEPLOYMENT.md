# TaskFlow — Phase 4 Production Deployment Guide

*Full-stack production live on Azure Kubernetes Service (AKS) and Netlify as of December 12, 2026.*

## 1. Neon PostgreSQL Setup
**Development**, **Isolated Integration-Testing**, and **Production** remain strictly separated across Neon branches:
1. **Development Branch (`ep-solitary-dust-bixx3pla`)**: Local development (`backend/.env`) and Docker Compose runtime checks.
2. **Isolated Integration-Testing Branch (`ep-super-truth-bislte7d`)**: `@ActiveProfiles("test")` / `TaskflowBackendApplicationTests`.
3. **Production Branch (`ep-wispy-heart-bihzet6t` / `-pooler`, expiration: Never)**:
   - Pooled URL (`SPRING_DATASOURCE_URL`) for HikariCP runtime queries (`?sslmode=require`).
   - Direct URL (`SPRING_FLYWAY_URL`) for Flyway migrations (`?sslmode=require`).
   - Note on schema-only Neon branches: if `users`/`tasks` exist with `0` rows in `flyway_schema_history`, verify schema/constraints/indexes match `V1`–`V3`, align `flyway_schema_history` non-destructively (without blindly enabling `baseline-on-migrate`), and validate `Successfully validated 3 migrations`.

## 2. Deployed Azure Container Registry & AKS Infrastructure (`eastasia`)
- **Subscription**: `Azure for Students` (`53ca60e6-5678-4cf9-a406-e9e6acfbc0ac`)
- **Resource Group**: `taskflow-rg`
- **ACR**: `taskflowkirusiganacr` (`taskflowkirusiganacr-a4gdbrhvf7fpc2gn.azurecr.io`, `Basic` SKU, `adminUserEnabled: false`)
- **Deployed Backend Image**: `taskflowkirusiganacr-a4gdbrhvf7fpc2gn.azurecr.io/taskflow-backend:7de4e91` (updated automatically via GitHub Actions OIDC run `48973464271`; initial release `:1.0.0` / `:11d0bb3` digest `sha256:1d59cc797527f5983c9dc261da0dfaf60b40fc38917edb80efa8e5043ad6497e`)
- **AKS Cluster (`taskflow-aks`)**:
  - Tier: `Free` (`$0.00/hr` control plane)
  - Kubernetes Version: `1.36.6`
  - Node Pool (`nodepool1`): `1 × Standard_D2as_v4` (`2 vCPUs`, `8 GiB RAM`, Ephemeral `32 GiB` OS disk on 50 GiB cache, cluster autoscaler disabled; single-node pod-level resilience, not multi-node HA)
  - Identity: System-assigned Managed Identity (`AcrPull` attached to `taskflowkirusiganacr`)
  - Load Balancer: Azure `Standard` Load Balancer (`20.239.118.155` Ingress PIP + `20.24.113.187` outbound PIP)
- **Ingress & HTTPS**:
  - **Traefik v3.8.1** (`traefik` namespace, `type: LoadBalancer` with Azure DNS label `taskflow-kirusigan-api`) + **`cert-manager` v1.17.1** (`letsencrypt-prod` `ClusterIssuer` HTTP-01)
  - **Public Backend HTTPS URL**: `https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`
- **Kubernetes Workloads (`infra/k8s/`, `taskflow` namespace)**:
  - `Deployment`: `2` replicas, non-root `uid=100` (`spring`), `RollingUpdate` (`maxUnavailable: 0`, `maxSurge: 1`), `requests: 200m / 512Mi`, `limits: 500m / 1Gi`, `startupProbe` + `readinessProbe` + `livenessProbe` on `/health`
  - `ConfigMap`: `SPRING_PROFILES_ACTIVE=prod`, `PORT=8080`, `APP_COOKIE_SECURE=true`, `APP_COOKIE_SAME_SITE=Lax`, `FORWARD_HEADERS_STRATEGY=framework`, `APP_CORS_ALLOWED_ORIGINS=https://taskflow-kirusigan.netlify.app,https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`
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
Configured Entra ID App Registration `taskflow-github-aks-cd` (`appId: e2d86a5c-a4b6-423b-8b72-9eb43854da20`) with federated trust for GitHub's immutable repository subject (`repo:kirusigan03@211012883/zenone-labs-fullstack-task-kirusigan@1490167541:ref:refs/heads/main`) and least-privilege roles (`Reader` + `AcrPush` scoped to `taskflowkirusiganacr`, `Azure Kubernetes Service Cluster User Role` scoped to `taskflow-aks`, and Kubernetes namespace-scoped `Role/taskflow-deployer` in `taskflow` — no `cluster-admin`). Verified end-to-end in GitHub Actions run `48973464271` (`test` `55/55` passed + `deploy-aks` `success`).

Configured in **GitHub Repository Settings → Secrets and variables → Actions**:
- **Test Secrets**: `TEST_DATASOURCE_URL`, `TEST_DATASOURCE_USERNAME`, `TEST_DATASOURCE_PASSWORD`, `TEST_FLYWAY_URL`, `TEST_FLYWAY_USER`, `TEST_FLYWAY_PASSWORD` (`ep-super-truth-bislte7d`)
- **Azure OIDC Secrets**: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`
- **Variable**: `AZURE_AKS_CD_ENABLED=true`

## 5. Frontend Deployment on Netlify (Live)
- **Live Frontend URL**: `https://taskflow-kirusigan.netlify.app` (`taskflow-kirusigan`, Free plan `nf_team_dev`, public access enabled with `sso_login: false`)
- **Build Configuration**: `base: "frontend"`, `command: "npm run build"`, `publish: ".next"`, `NODE_VERSION: "22"`, `@netlify/plugin-nextjs` (`frontend/netlify.toml` + `frontend/.node-version`)
- **Runtime Environment Variable**:
  - `BACKEND_URL=https://taskflow-kirusigan-api.eastasia.cloudapp.azure.com`
- **Same-Origin Proxy & CORS**: `/api/[...path]/route.ts` forwards requests server-side from Netlify to Azure HTTPS while preserving `HttpOnly; Secure; SameSite=Lax` cookies (`taskflow_token`, `XSRF-TOKEN`); `APP_CORS_ALLOWED_ORIGINS` on AKS includes `https://taskflow-kirusigan.netlify.app`.
- **GitHub Webhook Note**: Currently deployed via `netlify-git` remote builds (`netlify deploy --prod --remote`); enabling native GitHub push auto-deploy on Netlify requires authorizing the Netlify GitHub App in Netlify project settings.
