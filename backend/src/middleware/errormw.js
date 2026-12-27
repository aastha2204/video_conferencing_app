const errmw=(err,req,res,next)=>{
    let {status=500,message}=err;
    res.status(status).send(message);
};

module.exports=errmw;