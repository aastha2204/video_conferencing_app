const jwt=require('jsonwebtoken');

const socketauth=(socket,next)=>{
    try{
        const token=socket.handshake.auth.token;
        if(!token){
            return next(new Error("Access token required !"));
        };

        const decoded=jwt.verify(token,"ACCESS_TOKEN_SECRET");

        socket.user=decoded.userid;

        next();
    }catch(err){
        next(new Error("Invalid access token !"));;
    };

};

module.exports=socketauth;