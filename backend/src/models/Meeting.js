// {
//     roomId: String,
//     host: ObjectId,
//     participants: [ObjectId],
//     status: String,
//     startedAt: Date,
//     endedAt: Date
// }


const mongoose = require("mongoose");

const meetingSchema = new mongoose.Schema({

    roomId:{
        type: String,
        required: true,
        unique: true
    },

    host:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    participants:[{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],

    status:{
        type: String,
        enum: ["scheduled", "active", "ended"],
        default: "scheduled"
    },

    startedAt:{
        type: Date,
        default: null
    },

    endedAt:{
        type: Date,
        default: null
    },
},
{timestamps: true}
);

const Meeting=mongoose.model("Meeting",meetingSchema);

module.exports=Meeting;
