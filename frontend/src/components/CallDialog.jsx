import React, { useEffect, useRef, useState } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { AudioStream } from '@/lib/stream'
import { WavStreamPlayer } from "wavtools";
import { nanoid } from "nanoid";
import { Button } from '@/components/ui/button';


const BACKEND_URL = "http://localhost:4000";
const CallDialog = ({ number, voiceId, setOpenCallDialog }) => {
    //idle,calling,ended,connected
    const [status, setStatus] = useState("idle");
    const [duration, setDuration] = useState(0);
    const timer = useRef(null);
    const wsRef = useRef(null);
    const alreadyCalled = useRef(false);
    const wavStreamPlayerRef = useRef(new WavStreamPlayer({ sampleRate: 16000 }));
    const streamRef = useRef(null);
    const mediaRecorderRef = useRef(null);

    const formatDuration = (duration) => {
        const minutes = Math.floor(duration / 60);
        const seconds = duration % 60;
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

  

    const handleCall = async () => {
        try {
            const response = await fetch(`${BACKEND_URL}/call`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ to: number, voice_id: voiceId }),
            });

            if (!response.ok) {
                throw new Error("Failed to call");
            }
            const data = await response.json();
            const sessionId = data.sessionId;

            wavStreamPlayerRef.current.connect().then(() => console.log("Wav Stream Player Connected"));

            wsRef.current = new WebSocket(`${BACKEND_URL}/caller/${sessionId}`);
            wsRef.current.onopen = () => setStatus("calling");
            wsRef.current.onclose = endCall;


            wsRef.current.onmessage = (event) => {
                const data = JSON.parse(event.data);
                if (data.event === "start") {
                    console.log("Stream started");

                    setStatus("connected");
                    timer.current = setInterval(() => {
                        setDuration(prev => prev + 1);
                    }, 1000);

                    setTimeout(() => {
                        sendAudioChunks();
                    }, 4000);
                } else if (data.event === "media") {
                    const base64Audio = data.media.payload;
                    const audio = AudioStream.base64ToArrayBuffer(base64Audio);
                    const id = nanoid();
                    wavStreamPlayerRef.current.add16BitPCM(audio, id);
                }
            }
        } catch (error) {
            console.error(error);
        }
    }



    const sendAudioChunks = async () => {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            alert('Your browser does not support audio recording.');
            return;
        }

        streamRef.current = await navigator.mediaDevices.getUserMedia({
            audio: {
                sampleRate: 8000,
            }
        });


        mediaRecorderRef.current = new MediaRecorder(streamRef.current);
        mediaRecorderRef.current.ondataavailable = async (event) => {
            if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                const blob = event.data;
                const reader = new FileReader();
                reader.onload = () => {
                    if (reader.readyState == 2) {
                        const data = {
                            event: 'media',
                            media: {
                                payload: reader?.result?.split('base64,')[1]
                            }
                        }
                        wsRef.current.send(JSON.stringify(data));
                    }
                }
                reader.readAsDataURL(blob);
            }
        };
        mediaRecorderRef.current.start(100);
    }

    const endCall = () => {
        if(wsRef.current.readyState === WebSocket.OPEN){
            wsRef.current.close();
        }
        if (timer.current) {
            clearInterval(timer.current);
        }
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.stop();
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }
        setStatus("ended");
        setTimeout(() => {
            setOpenCallDialog(false);
        }, 1000);
    }

    useEffect(() => {
        if (!alreadyCalled.current) {
            handleCall();
            alreadyCalled.current = true;
        }

        return () => {
            endCall();
        }
    }, []);




    return (
        <div className='fixed inset-0 bg-black/50 flex items-center justify-center'>
            <Card className='w-full max-w-xl'>
                <CardHeader>
                    <CardTitle>Call</CardTitle>
                    <CardDescription>Call to a number and change your voice</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className='flex flex-col gap-2 items-center justify-center p-4'>
                        <h2 className='text-2xl font-bold text-center'>{number}</h2>
                        <h3 className='text-center text-sm text-muted-foreground'>
                            {
                                status != "connected" ? `${status}...` : formatDuration(duration)
                            }
                        </h3>
                        <Button onClick={endCall} disabled={status != "connected"} className='w-full mt-4'>End Call</Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

export default CallDialog