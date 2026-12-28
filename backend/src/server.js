const http=require('http');
const app=require('./app');
const {Server}=require('socket.io');
const server=http.createServer(app);
const io=new Server(server);
const socketauth=require('./middleware/socketauthmw');
const message = require("./models/Message");
const meeting=require("./models/Meeting");

const connectDB = require("./config/db");

io.use(socketauth);  //io.use(socketAuth) runs authentication before allowing a connection.

io.on("connection",(socket)=>{
    console.log("New user connected: ", socket.id);

    //join room
    socket.on("joinRoom",async({roomId})=>{
        try{
            const meeting=await meeting.findOne({roomId});
            if(!meeting){
                return socket.emit("error-msg",{
                    message: "Meeting not found"
                });
            };

            if(meeting.status==="ended"){
                return socket.emit("error-msg",{
                    message: "Meeting has already ended"
                });
            };

            if(meeting.participants.includes(socket.user)){
                return socket.emit("error-msg",{
                    message: "User already joined the meeting"
                });
            };

            socket.join(roomId);
            socket.roomId=roomId;
            console.log(`User ${socket.user} joined room ${roomId}`);

            socket.emit("room-joined",{
                message: "Successfully joined the room"
            });

            socket.to(roomId).emit("user-joined",{
                userId:socket.user,
                message:"A new participant joined"
            });

        }catch(err){
            socket.emit("error-msg",{
                message: "Something went wrong while joining the room",
            });
        };

    });


    //disconnect happens
    socket.on("disconnecting",()=>{
        console.log("User disconnecting: ",socket.user);

        for(const room of socket.rooms){
            socket.to(room).emit("user-left",{
                userId: socket.user,
                message: "A participant left the meeting"
            });
        };
    })


    //explicitly leaving the room
    socket.on("leave-room",({roomId})=>{
        if (!socket.rooms.has(roomId)) {
            return socket.emit("error-msg", {
                message: "You are not in this meeting room"
            });
        };

        socket.leave(roomId);

        socket.to(roomId).emit("user-left", {
            userId:socket.userId,
            message:"A participant left the meeting"
        });

        console.log(`${socket.userId} left room ${roomId}`);
    })
// - disconnecting → User's entire Socket.IO connection is closing.
// - leave-room → User exits one meeting but keeps their Socket.IO connection alive.



    //signalling
    socket.on("signal", ({roomId,targetSocketId,type,data})=>{
        //  if(!socket.rooms.has(roomId)){
        //     return socket.emit("error-message",{
        //         message: "You are not in this meeting room"
        //     });
        // }  or we can use room id thing 

        if (socket.roomId !== roomId) {
            return socket.emit("error-message", {
                message: "You are not in this meeting room"
            });
        };

        //It returns a Set of socket IDs belonging to that particular Socket.IO room.  and set can use has
        // const roomSocketsid= io.sockets.adapter.rooms.get(roomId);   

        // if(!roomSocketsid || !roomSocketsid.has(targetSocketId) || targetSocketId === socket.id){  
        //     return socket.emit("error-message", {
        //         message: "Target participant is not in this meeting"
        //     });
        // };  or do this 

        const targetSocket=io.sockets.sockets.get(targetSocketId);

        if(!targetSocket || !targetSocket.rooms.has(roomId) || targetSocketId===socket.id){
            return socket.emit("error-message",{
                message:"Invalid target participant"
            });
        };

        io.to(targetSocketId).emit("signal", {
            type,
            data,
            senderSocketId: socket.id
        });
    });


    //sending receiving msg 
    socket.on("send-msg",async({ roomId,content })=>{
        try {
            if(!socket.rooms.has(roomId)){
                return socket.emit("error-msg",{
                    message: "You are not in this meeting room"
                });
            };

            if(!content){
                return socket.emit("error-msg",{
                    message: "Message cannot be empty"
                });
            };

            const msg = await message.create({
                roomId,
                sender: socket.userId,
                content: content.trim()
            });

            io.to(roomId).emit("new-msg",{
                _id: msg._id,
                sender: socket.userId,
                content: msg.content,
                createdAt: msg.createdAt
            });

        }catch(err){
            socket.emit("error-msg", {
                message:"Failed to send message"
            });
        };
    });


    //msg hsitory 
    socket.on("get-messages",async({roomId})=>{
        try{
            if(!socket.rooms.has(roomId)){
                return socket.emit("error-msg",{
                    message:"You are not in this meeting room"
                });
            };

            const messages=await message.find({roomId})
                .sort({createdAt:1}) //sorts in asc order (1) by created at 
                .populate("sender","name profilePicture");

            socket.emit("prev-msg",messages);

        }catch(err){
            socket.emit("error-msg",{
                message:"Failed to fetch messages"
            });
        };
        
    });



    socket.on("disconnect", ()=>{
        console.log("User disconnected: ", socket.id);
    });

});

connectDB.then(() => {
    server.listen(8000, () => {
        console.log("Server listening on port 8000");
    });
});
