import WebSocket from 'ws';

export const textToSpeechService = (connection,config) => {
    const deepgramTTSWebsocketURL = `wss://api.deepgram.com/v1/speak?encoding=mulaw&sample_rate=8000&container=none&model=${config.voice_id}`;
    const options = {
      headers: {
        Authorization: `Token ${process.env.DEEPGRAM_API_KEY}`
      }
    };
    const ws = new WebSocket(deepgramTTSWebsocketURL, options);
  
    ws.onopen = () => console.log('deepgram TTS: Connected');
  
    ws.onmessage = async({data}) => {
        try {
            let json = JSON.parse(data.toString());
            console.log('deepgram TTS: ', data.toString());
            return;
        } catch (e) {
            // Ignore
        }
        
        const payload = data.toString('base64');
        const message = {
            event: 'media',
            streamSid: config.streamSid,
            media: {
            payload,
            },
        };
        const messageJSON = JSON.stringify(message);
        connection.send(messageJSON);
    }
  
    ws.onclose = () => console.log('deepgram TTS: Disconnected from the WebSocket server');
  
    ws.onerror = (error) => {
        console.log("deepgram TTS: error received");
        console.error(error);
    }

    return ws;
  }