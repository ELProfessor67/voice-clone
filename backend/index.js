import express from "express";
import expressWs from "express-ws";
import cors from "cors";
import Twillio from "./twillo.js";
import { v4 as uuidv4 } from "uuid";
import WaveFile from "wavefile";
import { textToSpeechService } from "./tts.js";
import { TranscriptionService } from "./stt.js";

const app = express();
const twillio = new Twillio();
expressWs(app);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const sessions = new Map();


app.post("/call", async (req, res) => {
    try {
        const {voice_id,to} = req.body;
        const sessionId = uuidv4();
        sessions.set(sessionId, {voice_id,to: undefined,number: to});
        
        const base_url = process.env.BACKEND_URL?.replace("http", "ws");
        const streamURL = `${base_url}/callee/${sessionId}`;


        const eventURL = `${process.env.BACKEND_URL}/event/${sessionId}`;
        console.log(eventURL,"eventURL")
        const call = await twillio.createCall(to, streamURL,eventURL);
        res.json({ call, sessionId });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post("/event/:sessionId", (req, res) => {
    const sessionId = req.params.sessionId;
    const session = sessions.get(sessionId);
    session?.to?.close();
    sessions.delete(sessionId);
    res.json({ message: "Call ended" });
});


app.ws("/caller/:sessionId", (ws, req) => {
    const sessionId = req.params.sessionId;
    const session = sessions.get(sessionId);
    console.log("Caller connected");
    sessions.set(sessionId, { ...session, to: ws });
});

app.ws("/callee/:sessionId", (ws, req) => {
    const sessionId = req.params.sessionId;
    const session = sessions.get(sessionId);

    let config = {
        streamSid: null,
        voice_id: session.voice_id,
    };


    console.log("Callee connected");
    const tts = textToSpeechService(ws,config);
    const stt = new TranscriptionService();

    //handle calle stream
    ws.on("message", (msg) => {
        const data = JSON.parse(msg);
        const event = data.event;
        
        if(event === "start"){
            config.streamSid = data.start.streamSid;
            console.log("Stream started");
            session?.to?.send(JSON.stringify({
                event: "start",
                streamSid: config.streamSid,
            }));
        }else if(event === "media"){
            const ulawPayload = Buffer.from(data.media.payload, "base64");
            const wav = new WaveFile.WaveFile();
            wav.fromScratch(1, 8000, '8m', ulawPayload);
            wav.fromMuLaw();
            wav.toSampleRate(16000);
            
            const pcmSamples = wav.data.samples;
            const pcmBase64 = Buffer.from(pcmSamples).toString("base64");
            

            session?.to?.send(JSON.stringify({
                event: "media",
                media: {
                    payload: pcmBase64,
                }
            }));
        }
        
    });

    
    
    // handle caller stream
    session?.to?.on("message", (msg) => {
        const data = JSON.parse(msg);
        const event = data.event;
        
        if(event === "media"){
            stt.send(data.media.payload);
        }
        
    });

    //handle stt
    stt.on("transcription", (transcript) => {
        console.log("Transcription: ", transcript);
        tts.send(JSON.stringify({ 'type': 'Speak', 'text': transcript }));
        tts.send(JSON.stringify({ 'type': 'Flush' }));
    });

    //disconnect login
    ws.on("close", () => {
        session?.to?.close();
        sessions.delete(sessionId);
        stt.close();
        tts.close();
    });

    session?.to?.on("close", () => {
        ws.close();
        sessions.delete(sessionId);
        stt.close();
        tts.close();
    });
});


app.listen(4000, () => {
    console.log("Server is running on port 3000");
});







