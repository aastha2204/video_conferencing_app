// {
//     roomId: String,
//     sender: ObjectId,
//     content: String,
//     createdAt: Date
// }

const mongoose = require("mongoose");


const messageSchema=new mongoose.Schema({

    roomId:{
        type: String,
        required: true,
        index: true
    },

    sender:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    content:{
        type: String,
        required: true,
        trim: true,
        maxlength: 2000
    },
},
{timestamps: true}
);

const Message=mongoose.model("Message",messageSchema);

module.exports=Message;