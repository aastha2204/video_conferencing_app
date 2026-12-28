const Meeting= require("../models/Meeting");
const genroomid= require("../utils/genroomids");
const wrapasync= require("../utils/wrapasync");
const expresserror= require("../utils/expresserror");


const createmeeting=wrapasync(async(req,res)=>{
   let meeting;
   let attempts=0;

   while(attempts<3 || !meeting){

        attempts++;
        const roomid=genroomid();

        try{
            meeting=await Meeting.create({
                roomId:roomid,
                host:req.user,
                participants: [req.user],
                status: "scheduled",
            });
        }catch(err){
            if(err.code!=11000){
                throw err;
            };
        };
   };

    if(!meeting){
        throw new expresserror(500,"Failed to create meeting after 3 attempts");
    };

    res.status(201).json({
        message: "Meeting created successfully",
        meeting
    });
});


//joining meeting controller
const joinmeeting=wrapasync(async(req,res)=>{
    const {roomId}=req.body;
    if(!roomId){
        throw new expresserror(400,"roomId is required");
    };

    const meeting=await Meeting.findOne({roomId});
    if(!meeting){
        throw new expresserror(404,"Meeting not found");
    };

    if(meeting.status==="ended"){
        throw new expresserror(400,"Meeting has already ended");
    };

    if(meeting.participants.includes(req.user)){
        throw new expresserror(400,"User already joined the meeting");
    };

    meeting.participants.push(req.user);
    if (meeting.status==="scheduled") {
        meeting.status="active";
        meeting.startedAt=new Date();
    };
    await meeting.save();

    res.status(200).json({
        message: "Joined meeting successfully",
        meeting
    });
});


//leaving meeting controller
const leavemeeting=wrapasync(async(req,res)=>{
    const {roomId}=req.body;
    if(!roomId){
        throw new expresserror(400,"roomId is required");
    };

    const meeting=await Meeting.findOne({roomId});
    if(!meeting){
        throw new expresserror(404,"Meeting not found");
    };

    if(meeting.status==="ended"){
        throw new expresserror(400,"Meeting has already ended");
    };

    if(!meeting.participants.includes(req.user)){
        throw new expresserror(400,"User is not part of the meeting");
    };

    meeting.participants=meeting.participants.filter(participant=>participant.toString()!==req.user.toString());

    await meeting.save();

    res.status(200).json({
        message: "Left meeting successfully",
        meeting
    });
});



//ending meeting controller
const endmeeting=wrapasync(async(req,res)=>{
    const {roomId}=req.body;
    if(!roomId){
        throw new expresserror(400,"roomId is required");
    };

    const meeting=await Meeting.findOne({roomId});
    if(!meeting){
        throw new expresserror(404,"Meeting not found");
    };

    if(meeting.host.toString()!==req.user.toString()){
        throw new expresserror(403,"Only the host can end the meeting");
    };

    if(meeting.status==="ended"){
        throw new expresserror(400,"Meeting has already ended");
    };

    meeting.status="ended";
    meeting.endedAt=new Date();
    meeting.participants=[];
    await meeting.save();

    res.status(200).json({
        message: "Meeting ended successfully",
        meeting
    });
});


//get meeting details controller
const getmeetingdetails=wrapasync(async(req,res)=>{
    const {roomId}=req.params;
    if(!roomId){
        throw new expresserror(400,"roomId is required");
    };

    const meeting=await Meeting.findOne({roomId})
    .populate("host","name email profilePic")
    .populate("participants","name email profilePic");
    if(!meeting){
        throw new expresserror(404,"Meeting not found");
    };

    const isParticipant=meeting.participants.some(
        participant=>participant._id.toString()===req.user.toString()
    );
    const isHost=meeting.host._id.toString()===req.user.toString();

    if(!isParticipant && !isHost){
        throw new expresserror(403,"Access denied, you are not a participant of this meeting");
    };

    res.status(200).json({
        message: "Meeting details fetched successfully",
        meeting
    });
});



module.exports={createmeeting,joinmeeting,leavemeeting,endmeeting,getmeetingdetails};