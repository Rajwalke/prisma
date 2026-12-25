import express  from "express";
import {prisma} from "./db"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import cookieParser from "cookie-parser"
const app=express();
import {signupSchema,signinSchema,orderSchema} from "./validation"
import { userAuth } from "../middelware/userAuth";
import { useId } from "react";

app.use(express.json());
app.use(cookieParser());
const balances = [
  {
    userId: 1,
    asset: "INR",
    available: 10000,
    locked: 0
  },
  {
    userId: 1,
    asset: "SOL",
    available: 5,
    locked: 0
  },
  {
    userId: 2,
    asset: "INR",
    available: 5000,
    locked: 2000
  }
];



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
app.post('/order/:side/:stockId/:totalQuantity/:perSharePrice', userAuth ,async(req,res)=>{
    const userId= req.userid;
    const schemaData=orderSchema.safeParse({
        ...req.params,...req.body
    });

    console.log("Schema Data",schemaData);
    if(!schemaData.success){
        res.status(403).json({
            message:schemaData.error?.issues[0]?.message
        });
        return;
    }
    const {side,stockSymbol,stockId,totalQuantity,perSharePrice,type}=schemaData.data;
     const stockInfo=await prisma.stock.findUnique({
            where:{
                id:stockId
            }
        })
        if(!stockInfo){
            res.status(403).json({
                message:"Stock Not Fond"
            });
            return;
        }
    if(side==="buy"){
       const totalStockPrice:number= stockInfo?.perSharePrice * totalQuantity
        
        const checkBalance =balances.find((index)=>{
            if(index.userId===userId &&  index.asset==="INR") return index;
        });
        if(!checkBalance){
            res.status(403).json({
                message:"INR balance not found"
            });
            return;
        }
        if(checkBalance?.available  <totalStockPrice){
            res.status(403).json({
                message:"Insufficent balance to buy this stock !"
            });
            return
        }
        
        // check the type
        const typeOfOrder : "market" | "limit" =(stockInfo.perSharePrice === perSharePrice) ?  "market" : "limit"
        const orderPlaced=await prisma.order.create({
            data:{
                userid:userId,
                side:side,
                price:totalStockPrice,
                quantity:totalQuantity,
                type:typeOfOrder,
                filledQty:0,
            }
        })
        
    }else{

    }

    res.json({
        userid_:userId,
        message:"Order placed ! "
    })
})
app.listen(4000,()=>{
    console.log("server is running on port 4000");
});