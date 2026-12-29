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

            const existingSockets=await io.in(roomId).fetchSockets();   //sending part.details sotaht can be used in signal in toid

            const existingParticipants=existingSockets.map(participantSocket=>({
                socketId:participantSocket.id,
                userId:participantSocket.user
            }));

            socket.join(roomId);
            socket.roomId=roomId;
            console.log(`User ${socket.user} joined room ${roomId}`);

            socket.emit("existing-participants",existingParticipants);

            socket.emit("room-joined",{
                message: "Successfully joined the room"
            });

            socket.to(roomId).emit("user-joined",{
                userId:socket.user,
                message:"A new participant joined"
            });

            // - existing-participants → new user receives existing participants.
            // - user-joined → existing users receive the new participant's socket ID.

        }catch(err){
            socket.emit("error-msg",{
                message: "Something went wrong while joining the room",
            });
        };

    });


    //disconnect happens
    socket.on("disconnecting",async ()=>{
        for(const roomId of socket.rooms){
            if(roomId===socket.id){
                continue;
            };

            const roomSockets=io.sockets.adapter.rooms.get(roomId);

            const anotherTabConnected=roomSockets &&
                [...roomSockets].some(socketId=>{
                    if(socketId===socket.id){
                        return false;
                    };

                    const otherSocket=io.sockets.sockets.get(socketId);

                    return otherSocket && otherSocket.user===socket.user;
                });

            if(anotherTabConnected){
                continue;
            };

            try{
                await meeting.updateOne(
                    {
                        roomId,
                        participants:socket.user,
                        status:{$ne:"ended"}
                    },
                    {
                        $pull:{participants:socket.user}
                    }
                );

                socket.to(roomId).emit("error-msg",{
                    userId:socket.user,
                    message:"A participant disconnected"
                });

                console.log(`${socket.user} disconnected from ${roomId}`);

            }catch(err){
                console.log("Disconnect cleanup failed:",err.message);
            };
        };
    });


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



    //ending the meeting 
    socket.on("end-room",async({roomId})=>{
        io.to(roomId).emit("meeting-ended",{
            message:"The host has ended the meeting"
        });

        const roomSockets=io.sockets.adapter.rooms.get(roomId);

        if(roomSockets){
            for(const socketId of roomSockets){
                const participantSocket=io.sockets.sockets.get(socketId);
                participantSocket.leave(roomId);
            };
        };
    });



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
