import { password } from "bun";
import {email, z} from "zod";

export const signupSchema=z.object({
    username:z.string().min(3, 'user name should atleast 3 charcter'),
    email:z.email(),
    password: z.string().min(6, "Please enter atleast 6 digit password")
      .regex(/[A-Z]/, 'At least one uppercase in password')
      .regex(/[a-z]/, 'At least one lowercase  in password')
      .regex(/[0-9]/, 'At least one number  in password')
      .regex(/[^A-Za-z0-9]/, 'At least one symbol  in password')
})

export const orderSchema=z.object({
  side:z.enum(["buy" , "sell"]),
  type:z.enum(["limit","market"]),
  stockId:z.int(),
  perSharePrice:z.float64(),
  stockSymbol:z.string(),
  totalQuantity:z.int()
})

export const signinSchema=z.object({
    email:z.email(),
       password:z.string().min(6,"Please enter atleast 6 digit password")
         .regex(/[A-Z]/, 'At least one uppercase in password')
         .regex(/[a-z]/, 'At least one lowercase  in password')
         .regex(/[0-9]/, 'At least one number  in password')
         .regex(/[^A-Za-z0-9]/, 'At least one symbol  in password')
})

export const deleteOrderSchema=z.object({
  orderId:z.coerce.number().int()
})