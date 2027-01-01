import express  from "express";
import {prisma} from "./db"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import cookieParser from "cookie-parser"
const app=express();
import {signupSchema,signinSchema,orderSchema,deleteOrderSchema} from "./validation"
import { userAuth } from "../middelware/userAuth";
import { useId } from "react";
import { Param } from "@prisma/client/runtime/client";
import { Prisma } from "../generated/prisma/client";

app.use(express.json());
app.use(cookieParser());
let balances = [
  {
    userId: 1,
    asset: "INR",
    available: 10000,
    locked: 0
  },
  {
    userId: 1,
    stockid:1,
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
    const userId= req.userid!;
    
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
    const typeOfOrder : "market" | "limit" =(stockInfo.perSharePrice === perSharePrice) ?  "market" : "limit"
    
    if(side==="buy"){
    const totalStockPrice:number=perSharePrice * totalQuantity;
        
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
        // balance locked for this order
        const lockedBalanced=balances.find((index)=>{
            if(index.userId===userId && index.asset==='INR'){
                index.locked+=totalStockPrice;
                index.available-=totalStockPrice
            };
        })
        if(!lockedBalanced){
            res.status(403).json({
                message:"Server error : balanced not locked"
            });
            return;
        }
        // check the type
        const orderPlaced=await prisma.order.create({
            data:{
                userid:userId,
                side:side,
                stockId:stockId,
                price:totalStockPrice,
                quantity:totalQuantity,
                type:typeOfOrder,
                filledQty:0,
            }
        })
        if(!orderPlaced){
            res.status(403).json({
                message:"Somehting went wrong"
            });
            return;
        }
    }else{
        // total qunaity user selected of that stock have the user in balance 
        const totalStockPrice:number= perSharePrice * totalQuantity

        const checkQantity=balances.find((i)=>i.userId===userId && i.stockid===stockId);
        if(!checkQantity){
            res.status(403).json({
                message:"You don't have shares in your pocket!"
            });
            return;
        }

        if(totalQuantity>checkQantity?.available){
            res.status(403).json({
                message:"you have only "+checkQantity.available+" shares of "+ checkQantity.asset 
            });
            return;
        }
        const lockedStock=balances.find((i)=>{
            if(i.userId===userId && i.stockid===stockId){
                i.available-=totalQuantity;
                i.locked+=totalQuantity ;
            }
        });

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
    }

    res.json({
        userid_:userId,
        message:"Order placed ! "
    })
})
app.delete("/order/:orderId",userAuth,async(req,res)=>{
    try{
    const userId=req.userid;
    const input=deleteOrderSchema.safeParse(req.params);
        if(!input.success){
        res.status(403).json({
            message:"Order ID is Invalide !"
        });
        return;
    }
    const orderId=input.data.orderId;

    const orderInfo=await prisma.order.findUnique({
        where:{
            id : orderId,
            userid:userId
        }
    });
    if(!orderInfo){
        res.status(404).json({
            message:"order Not found"
        });
        return;
    }

    if(orderInfo.side==="buy"){
        const stockBalanceInfo=balances.find((i)=>{
            if(i.asset==='INR' && i.userId===userId){
                let remaningStockValue=(orderInfo.price) * (orderInfo.quantity - orderInfo.filledQty);
                i.locked-=remaningStockValue;
                i.available+=remaningStockValue;
            }
        })
    }else{
        const stockBalanceInfo=balances.find((i)=>{
            if(i.userId===userId && i.stockid===orderInfo.stockId){
                i.available+=i.locked ;
                i.locked=0;
            }
        });
    }

    const deleteOrder=await prisma.order.delete({
        where:{
            id:orderId,
        }
    });

    res.status(200).json({
        message:"order Deleted "
    });
    }catch(err){
        const error = err as { code?: string };

        if(error.code==="P2025"){
            res.status(403).json({
                message:"Invalide Order ID !"
            });
            return;
        }
            res.status(500).json({
        message: "Internal server error"
    });

    }
})
app.listen(4000,()=>{
    console.log("server is running on port 4000");
}); 