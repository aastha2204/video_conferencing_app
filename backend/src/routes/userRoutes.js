const express=require('express');
const router=express.Router();
const {signup,login,refresh,logout} = require("../controllers/userController");
const authmw=require("../middleware/authmw");


router.post("/signup",signup);
router.post("/login",login);
router.post("/refresh",refresh);
router.post("/logout",authmw,logout);

module.exports=router;