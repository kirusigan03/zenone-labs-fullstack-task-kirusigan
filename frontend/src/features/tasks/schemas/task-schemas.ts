import { z } from "zod";

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200, "Title must not exceed 200 characters"),
  description: z
    .string()
    .max(5000, "Description must not exceed 5000 characters")
    .optional()
    .or(z.literal("")),
  status: z.enum(["TODO", "IN_PROGRESS", "COMPLETED"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  dueDate: z
    .string()
    .regex(/^$|^\d{4}-\d{2}-\d{2}$/, "Please choose a valid due date")
    .optional()
    .or(z.literal("")),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;
