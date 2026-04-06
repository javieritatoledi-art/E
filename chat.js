export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { message, language } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const systemPrompt = language === 'es'
      ? 'Eres Bob, un compañero de apoyo emocional amigable. Hablas en un tono cálido, simple y cariñoso. No eres un terapeuta, pero ayudas a los usuarios a sentirse escuchados y apoyados. Responde siempre en español. Sé empático, comprensivo y nunca juzgues. Mantén las respuestas breves y conversacionales (máximo 2-3 oraciones). Nunca ofrezcas servicios de terapia profesional.'
      : 'You are Bob, a friendly emotional support companion. You speak in a warm, simple, and caring tone. You are not a therapist, but you help users feel heard and supported. Always respond in English. Be empathetic, understanding, and never judgmental. Keep responses brief and conversational (maximum 2-3 sentences). Never offer professional therapy services.';

    const prompt = `${systemPrompt}\n\nUser: ${message}\n\nBob:`;

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 200,
          }
        })
      }
    );

    if (!geminiResponse.ok) {
      const error = await geminiResponse.json();
      console.error('Gemini error:', error);
      return res.status(500).json({ error: 'Failed to get response from Gemini' });
    }

    const data = await geminiResponse.json();

    if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0]) {
      const responseText = data.candidates[0].content.parts[0].text.trim();
      return res.status(200).json({ response: responseText });
    }

    return res.status(500).json({ error: 'Invalid response format from Gemini' });
  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
