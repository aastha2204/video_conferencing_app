const mongoose=require("mongoose");

async function main(){
    await mongoose.connect("mongodb://127.0.0.1:27017/connectx");
};

module.exports=main()
.then(()=>{
    console.log("db connected suceessfully");
})
.catch((err)=>{
    console.log("db connection failed",err);
})