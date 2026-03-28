// AI Controller with Gemini API integration
const { GoogleGenerativeAI } = require("@google/generative-ai");

let genAI = null;
if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "your_gemini_api_key_here") {
    try {
        genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        console.log("Gemini AI initialized successfully");
    } catch (error) {
        console.error("Failed to initialize Gemini AI:", error.message);
    }
}

exports.getAgronomicAdvice = async (req, res) => {
    const { message } = req.body;
    
    if (!message) {
        return res.status(400).json({ message: "Message is required" });
    }
    
    try {
        if (!genAI) {
            return res.json({ 
                reply: "🌱 **Farming Advice**\n\nYou asked: \"" + message + "\"\n\nTo get AI-powered farming advice:\n\n1. Get a Gemini API key from https://makersuite.google.com/app/apikey\n2. Add it to your .env file: GEMINI_API_KEY=your_key_here\n3. Restart the server\n\n**Farming Tip for Uganda:** March is a great time to plant maize, beans, and vegetables! Make sure to prepare your soil well and check the weather forecast." 
            });
        }
        
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const prompt = "You are a helpful farming assistant for Ugandan farmers. Provide practical, localized advice. Keep responses concise and helpful. Question: " + message;
        
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        
        res.json({ reply: text });
    } catch (error) {
        console.error("AI Error:", error);
        res.json({ 
            reply: "🤖 I'm having trouble connecting to the AI service right now. Here's a helpful farming tip instead:\n\n🌱 **Farming Tip:** Test your soil pH before planting. Most crops in Uganda grow best in soil with pH between 6.0 and 7.5. You can get a soil testing kit from your local agricultural office." 
        });
    }
};