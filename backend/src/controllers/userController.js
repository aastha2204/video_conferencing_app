const User= require("../models/User");
const bcrypt= require("bcrypt");
const jwt=require("jsonwebtoken");

const wrapasync = require("../utils/wrapasync");
const expresserror = require("../utils/expresserror");

const Refreshtoken = require("../models/refreshtokens");
const gentokens = require("../utils/gentoken");
const crypto = require("crypto");

const cookiesoptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000 
};


//signup controller

const signup= wrapasync(async(req,res)=>{
    const {name,email,password}=req.body;

    const existinguser=await User.findOne({email});
    if(existinguser){
        throw new expresserror(400,"User already exists");
    };

    const hashedps=await bcrypt.hash(password,12);

    const newuser=await User.create({
        name:name,
        email:email,
        password:hashedps
    });

    res.status(201).json({
        message: "User registered successfully",
        user:{
            id: newuser._id,
            name: newuser.name,
            email: newuser.email
        }
    });
});


//login controller

const login= wrapasync(async(req,res)=>{
    const{email,password}=req.body;

    const user=await User.findOne({email});
    if(!user){
        throw new expresserror(400,"Invalid email or password");
    };

    const ismatch=await bcrypt.compare(password,user.password);
    if(!ismatch){
        throw new expresserror(400,"Invalid email or password");
    };

    const {at,rt}=gentokens(user._id);

    await Refreshtoken.create({
        user:user._id,
        tokenHash:crypto.createHash("sha256").update(rt).digest("hex"),
        expiresAt: new Date(Date.now() + 7*24*60*60*1000)  //new Date()  return a date obj 
    });

    res.cookie("refreshtoken",rt,cookiesoptions);

    res.status(200).json({
        message:"Login successful",
        at,
        user:{
            id: user._id,
            name: user.name,
            email: user.email
        }
    });

});


//refresh token controller

const refresh= wrapasync(async(req,res)=>{
    const oldrt=req.cookies.refreshtoken;
    if(!oldrt){
        throw new expresserror(401,"Refresh token required !");
    };

    const decoded=jwt.verify(oldrt,"REFRESH_TOKEN_SECRET");
    if(!decoded){
        throw new expresserror(401,"Invalid refresh token !");
    };

    const oldrtHash=crypto.createHash("sha256").update(oldrt).digest("hex");

    const storedrt=await Refreshtoken.findOne({tokenHash:oldrtHash});
    if(!storedrt){
        throw new expresserror(401,"Refresh token invalid!");
    };

    const {at,rt}=gentokens(decoded.userid);

    await Refreshtoken.findOneAndUpdate(
        {_id: storedrt._id},
        {
            tokenHash:crypto.createHash("sha256").update(rt).digest("hex"),
            expiresAt:new Date(Date.now() + 7*24*60*60*1000)
        },
        //{new: true}
        {returnDocument:"after"}
    );

    //or u can write this instead of findOneAndUpdate
    // storedrt.tokenHash=crypto.createHash("sha256").update(rt).digest("hex");
    // storedrt.expiresAt=new Date(Date.now() + 7*24*60*60*1000);
    // await storedrt.save();

    res.cookie("refreshtoken",rt,cookiesoptions);


    res.status(200).json({
        message:"Token refreshed successfully",
        at
    });
});



//logout controller
const logout= wrapasync(async(req,res)=>{
    const rt=req.cookies.refreshtoken;

    if(rt){
        const rthash=crypto.createHash("sha256").update(rt).digest("hex");
        await Refreshtoken.findOneAndDelete({tokenHash:rthash});
    };

    res.clearCookie("refreshtoken",cookiesoptions);

    res.status(200).json({
        message:"Logout successful"
    });
});











module.exports={signup,login,refresh,logout};
