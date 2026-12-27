const express=require('express');
const app=express();
app.use(express.json());
app.use(express.urlencoded({extended:true}));
const cookieParser = require("cookie-parser");
app.use(cookieParser());

const userRoutes = require("./routes/userRoutes");
const errormw = require("./middleware/errormw");


app.use("/users", userRoutes);


app.use(errormw);

module.exports=app;
