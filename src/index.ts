import express  from "express";
import {prisma} from "./db"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import cookieParser from "cookie-parser"
const app=express();
import {signupSchema,signinSchema} from "./validation"
import { userAuth } from "../middelware/userAuth";

app.use(express.json());
app.use(cookieParser());

app.post("/signup",async(req,res)=>{
    
    const signupData=signupSchema.safeParse(req.body);
    if(!signupData.success){
         res.status(403).json({
            message:"validation error: "+signupData?.error?.issues[0]?.message
        });
        return;
    }
    const {username,email,password}=signupData.data
    const checkUserExist=await prisma.user.findUnique({
        where:{
            email:email
        }
    })
    if(checkUserExist){
        res.status(403).json({
            message:"Alredy Regsiter ! Please Signin"
        });
        return;
    }
    const hashPassword=await bcrypt.hash(password,10);
    const addUser=await prisma.user.create({
        data:{
            username:username,
            email:email,
            password:hashPassword,
        }
    });
    console.log("add user ",addUser);
    if(!addUser){
        res.status(403).json({
            'message':'something went wrong !'
        });
        return;
    }
    res.send("signup succesfully !")
});
app.post("/signin",async(req,res)=>{
   
    const signinData=signinSchema.safeParse(req.body);
       if(!signinData.success){
         res.status(403).json({
            message:"validation error: "+signinData?.error?.issues[0]?.message
        });
        return;
    }
    const {email,password}=signinData.data
    const checkUser=await prisma.user.findUnique({
        where:{
            email:email
        }
    })
    console.log("check user ",checkUser);
    if(!checkUser){
        res.status(403).json({
            message:"User not found ! Please signup"
        });
        return;
    }
  
    const checPassword=await bcrypt.compare(password,checkUser?.password)

    if(!checPassword){
        res.status(403).json({
            message:"Wrong Password ! Please enter correct password "
        });
        return;
    }
    const token=jwt.sign({
        id:checkUser.id,
    },"Raj@2004");

    res.cookie("token",token);
    res.json({
        token:token,
        message:checkUser.username+"signin succesfully !"
    })
});
app.post('/order', userAuth ,async(req,res)=>{
    const userId= req.userid;
    res.json({
        userid_:userId,
        message:"Order placed ! "
    })
})
app.listen(4000,()=>{
    console.log("server is running on port 4000");
});