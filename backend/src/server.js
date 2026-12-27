const http=require('http');
const app=require('./app');
const {Server}=require('socket.io');
const server=http.createServer(app);
const io=new Server(server);


const connectDB = require("./config/db");

io.on("connection",(socket)=>{
    console.log("New user connected: ", socket.id);

    socket.on("disconnect", ()=>{
        console.log("User disconnected: ", socket.id);
    });
});

connectDB.then(() => {
    server.listen(8000, () => {
        console.log("Server listening on port 8000");
    });
});
