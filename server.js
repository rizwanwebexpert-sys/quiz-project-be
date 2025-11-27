const express = require('express');
const dotenv = require('dotenv');
const { OpenAI } = require('openai');
const app = express();  
const port = 5000;
dotenv.config();

app.use(express.json());

app.post('/', async(req, res) => {
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const assistant_id = process.env.ASSISTANT_ID;
const dataa= req?.body;
console.log("dataa",dataa);

// Single thread for all conversations
let globalThreadId = null;

  try {
    const { message } = req?.body;
    console.log("req body", req?.body);
    

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Get or create global thread
    if (!globalThreadId) {
      const thread = await client.beta.threads.create();
      globalThreadId = thread.id;
      console.log('Created new thread:', globalThreadId);
    }

    // --- Send user message to thread ---
    await client.beta.threads.messages.create(globalThreadId, {
      role: "user",
      content: message
    });

    // --- Run assistant and wait for completion ---
    let run = await client.beta.threads.runs.createAndPoll(globalThreadId, {
      assistant_id: assistant_id
    });

    console.log('Run completed with status:', run.status);

    // --- Fetch assistant replies ---
    const messages = await client.beta.threads.messages.list(globalThreadId);

    // Get the latest assistant message
    const assistantMessage = messages.data.find(msg => msg.role === "assistant");
    
    if (assistantMessage && assistantMessage.content[0]) {
      return res.status(200).json({
        reply: assistantMessage.content[0].text.value
      });
    } else {
      return res.status(500).json({ error: 'No assistant response found' });
    }

  } catch (error) {
    console.error('Error details:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: error.message 
    });
  }
});
app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});