import z from "zod";

  export const NewComplaintEventSchema = z.object({
    event: z.string(),
    data: z.object({
      complaint: z.string().trim().min(1)
    })
  });

  export type NewComplaintEvent= z.infer<typeof NewComplaintEventSchema>;