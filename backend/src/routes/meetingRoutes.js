const express=require('express');
const router=express.Router();
const authmw=require("../middleware/authmw");
const {createmeeting,joinmeeting,leavemeeting,endmeeting,getmeetingdetails}=require("../controllers/meetingController");

router.post("/create",authmw,createmeeting);
router.post("/join",authmw,joinmeeting);
router.post("/leave",authmw,leavemeeting);
router.post("/end",authmw,endmeeting);
router.get("/details/:roomId",authmw,getmeetingdetails);

module.exports=router;