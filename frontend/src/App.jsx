import React, { useState } from 'react'
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import CallDialog from '@/components/CallDialog';

const listOfVoices = [
  {
    name: "Odysseus",
    voiceId: "aura-2-odysseus-en",
    voiceGender: "Male",
  },
  {
    name: "Thalia",
    voiceId: "aura-2-thalia-en",
    voiceGender: "Female",
  },
  {
    name: "Apollo",
    voiceId: "aura-2-apollo-en",
    voiceGender: "Male",
  },
]


const App = () => {
  const [number, setNumber] = useState("");
  const [voiceId, setVoiceId] = useState("aura-2-odysseus-en");
  const [openCallDialog, setOpenCallDialog] = useState(false);

  const handleCall = () => {
    if (!number) {
      alert("Please enter a number");
      return;
    }
    if (!voiceId) {
      alert("Please select a voice");
      return;
    }
    setOpenCallDialog(true);
  }

  return (
    <>
      <div className='text-white h-screen w-screen'>
        <div className='flex flex-col items-center justify-center h-full'>
          <Card className='w-full max-w-xl'>
            <CardHeader>
              <CardTitle className='text-2xl font-bold'>Voice Caller with Voice Changer</CardTitle>
              <CardDescription className='text-sm text-gray-500'>Call to a number and change your voice</CardDescription>
            </CardHeader>
            <CardContent className='flex flex-col gap-2'>
              <div className='flex flex-col gap-2'>
                <label htmlFor='number'>Number</label>
                <Input type='tel' placeholder='Ex - +1 234 567 890' value={number} onChange={(e) => setNumber(e.target.value)} />
              </div>

              <div className='flex flex-col gap-2'>
                <label htmlFor='voiceId'>Voice</label>

                <Select value={voiceId} onValueChange={setVoiceId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a voice" />
                  </SelectTrigger>
                  <SelectContent>
                    {listOfVoices.map((voice) => (
                      <SelectItem key={voice.voiceId} value={voice.voiceId}>{voice.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

            </CardContent>
            <CardFooter>
              <Button className='w-full' onClick={handleCall}>Call</Button>
            </CardFooter>
          </Card>
        </div>
      </div>
      {openCallDialog && <CallDialog number={number} voiceId={voiceId} setOpenCallDialog={setOpenCallDialog}/>}
    </>
  )
}

export default App