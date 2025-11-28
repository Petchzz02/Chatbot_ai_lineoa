require('dotenv').config();
const express = require('express');
const line = require('@line/bot-sdk');
const fs = require('fs');
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const config = {
  channelAccessToken: process.env.CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.CHANNEL_SECRET,
};

// เตรียมข้อมูลให้ AI
let knowledgeContext = "";
try {
  const rawData = fs.readFileSync('knowledge.json');
  knowledgeContext = JSON.stringify(JSON.parse(rawData));
  console.log('Knowledge Base Loaded!');
} catch (err) { console.error('Error loading knowledge', err); }

// Setup AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-pro" });

// Line Middleware
app.post('/webhook', line.middleware(config), (req, res) => {
  Promise.all(req.body.events.map(handleEvent)).then((result) => res.json(result));
});

async function handleEvent(event) {
  if (event.type !== 'message' || event.message.type !== 'text') return Promise.resolve(null);
  
  const userMsg = event.message.text;
  let replyText = "ระบบขัดข้อง";

  try {
    const prompt = `
      Context: ${knowledgeContext}
      Role: Helpful IT Support Bot.
      Task: Answer the user's question based ONLY on the Context provided. 
      If not found in context, politely say you don't know and ask them to contact admin.
      User Question: "${userMsg}"
    `;
    const result = await model.generateContent(prompt);
    replyText = result.response.text();
  } catch (e) { console.error(e); }

  const client = new line.Client(config);
  return client.replyMessage(event.replyToken, { type: 'text', text: replyText });
}

app.listen(process.env.PORT || 3000, () => console.log('Bot is running on port 3000'));