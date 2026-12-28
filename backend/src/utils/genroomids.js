const crypto=require("crypto");
// randomBytes(6) generates 6 random bytes.    //One byte = 8 bits = 2 hexadecimal characters.

const genroomid=()=>{
    const roomid=crypto.randomBytes(6).toString("hex");
    return roomid;      
};

module.exports=genroomid;

