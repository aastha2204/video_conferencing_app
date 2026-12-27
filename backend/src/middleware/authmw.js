const jwt=require('jsonwebtoken');
const expresserror = require("../utils/expresserror");
const wrapasync = require("../utils/wrapasync");

const authmw=wrapasync(async(req,res,next)=>{
    const authheader=req.headers.authorization;

    if(!authheader || !authheader.startsWith("Bearer ")){
        throw new expresserror(401,"access token required !");
    };

    const token=authheader.split(" ")[1];

    const decoded=jwt.verify(token,"ACCESS_TOKEN_SECRET");

    req.user=decoded.userid;

    next();
});


module.exports=authmw;