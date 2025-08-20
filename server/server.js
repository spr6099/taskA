// server.js
import express from "express";
import mongoose from "mongoose";
import bodyParser from "body-parser";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();
const app = express();
app.use(bodyParser.json());
app.use(cors());

// helper function to safely clean JSON response
function cleanJSONResponse(content) {
  if (!content) return null;

  // Remove code block markers if model adds them
  let cleaned = content
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  // Extract only the first valid JSON array/object
  const match = cleaned.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  return match ? match[0] : cleaned;
}

// MongoDB connection
mongoose.connect(process.env.Mongo_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Schemas
const investorSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // uniqueness here
  focusIndustry: String,
  stage: String,
  geography: String,
  pastInvestments: [String],
  checkSize: String,
});

const startupSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // uniqueness here
  description: String,
  industry: String,
  stage: String,
  fundingSought: String,
  location: String,
});

const Investor = mongoose.model("Investor", investorSchema);
const Startup = mongoose.model("Startup", startupSchema);

// ✅ OpenAI v4 setup
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Seed sample data
app.post("/seed", async (req, res) => {
  const investorCount = await Investor.countDocuments();
  const startupCount = await Startup.countDocuments();

  if (investorCount === 0 && startupCount === 0) {
    await Investor.insertMany(investors);
    await Startup.insertMany(startups);
    return res.send("Sample data seeded!");
  }

  res.send("Data already exists, skipping seed.");
});

// ✅ Routes
app.get("/investors", async (req, res) => {
  const Allinvestors = await Investor.find();
  res.json(Allinvestors);
});

app.get("/startups", async (req, res) => {
  const Allstartups = await Startup.find();

  res.json(Allstartups);
});

// ---- Startup route ----
app.get("/match/startup/:id", async (req, res) => {
  try {
    const startup = await Startup.findById(req.params.id);
    const investors = await Investor.find();

    const prompt = `You are a VC matchmaker.
    Startup: ${JSON.stringify(startup)}
    Investors: ${JSON.stringify(investors)}
    Return ONLY a JSON array with exactly 3 matches.
    Each object must have:
      - "investor" (the matched investor's name)
      - "reason" (why they are a good match)
    Do not include any other fields.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    });

    const rawContent = completion.choices[0].message.content;
    const cleaned = cleanJSONResponse(rawContent);
    const matches = JSON.parse(cleaned);

    // ✅ Only return matched items
    res.json(matches);
  } catch (err) {
    console.error("Error in /match/startup/:id:", err);
    res.status(500).send("Error generating matches");
  }
});

// ---- Investor route ----
app.get("/match/investor/:id", async (req, res) => {
  try {
    const investor = await Investor.findById(req.params.id);
    const startups = await Startup.find();

    const prompt = `You are a VC matchmaker.
    Investor: ${JSON.stringify(investor)}
    Startups: ${JSON.stringify(startups)}
    Return ONLY a JSON array with exactly 2 matches.
    Each object must have:
      - "startup" (the matched startup's name)
      - "reason" (why they are a good match)
    Do not include any other fields.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    });

    const rawContent = completion.choices[0].message.content;
    const cleaned = cleanJSONResponse(rawContent);
    const matches = JSON.parse(cleaned);

    // ✅ Only return matched items
    res.json(matches);
  } catch (err) {
    console.error("Error in /match/investor/:id:", err);
    res.status(500).send("Error generating matches");
  }
});

app.listen(5000, () => console.log("✅ Server running on port 5000"));
