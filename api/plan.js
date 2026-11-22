
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const {
      budget,
      members,
      days,
      startingPoint,
      destination,
      tourismType,
      interests
    } = req.body || {};

    if (
      !Number.isFinite(Number(budget)) ||
      Number(budget) <= 0 ||
      !Number.isInteger(Number(members)) ||
      Number(members) < 1 ||
      !Number.isInteger(Number(days)) ||
      Number(days) < 1
    ) {
      return res.status(400).json({
        error: "Please enter valid travel details."
      });
    }

    const prompt = `
You are TravelMate AI, a smart tourism assistant.

Create a personalised travel plan using:

Budget: ₹${budget}
Members: ${members}
Duration: ${days} days
Starting location: ${startingPoint || "Not specified"}
Preferred destination: ${destination || "Suggest destinations"}
Tourism type: ${tourismType || "Any"}
Interests: ${interests || "General sightseeing"}

Your tasks:

1. Recommend suitable destinations.
2. Create a day-by-day itinerary.
3. Suggest tourist attractions.
4. Estimate transport expenses.
5. Estimate accommodation expenses.
6. Estimate food expenses.
7. Estimate sightseeing expenses.
8. Calculate the approximate total cost.
9. Keep the plan within the budget.
10. Consider the number of travellers.
11. Suggest affordable alternatives.
12. Explain why the destination is suitable.

Use Indian Rupees.

Be realistic. Do not invent confirmed ticket prices,
opening hours or live availability.
Clearly mention that costs are estimates.

Return plain text with clear headings and bullet points.
`;

    const model = "gemini-3.5-flash-lite";

    
const requestBody = {
  contents: [
    {
      parts: [{ text: prompt }]
    }
  ],
  generationConfig: {
    temperature: 0.7,
    maxOutputTokens: 3000
  }
};


let response;

for (let attempt = 0; attempt < 4; attempt++) {
  response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY
      },
      body: JSON.stringify(requestBody)
    }
  );

  if (response.status !== 503) {
    break;
  }

  if (attempt < 3) {
    const delay = 1000 * Math.pow(2, attempt);
    const jitter = Math.random() * 500;

    await new Promise(resolve =>
      setTimeout(resolve, delay + jitter)
    );
  }
}

const data = await response.json();



    if (!response.ok) {
  console.error("Gemini error:", data);

  if (response.status === 503) {
    return res.status(503).json({
      error: "Our AI service is currently busy. Please try again in a minute."
    });
  }

  return res.status(502).json({
    error: "Unable to generate your travel plan. Please try again."
  });
}

    const result = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("");

    if (!result) {
      return res.status(502).json({
        error: "No travel plan was generated."
      });
    }

    return res.status(200).json({ result });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Something went wrong."
    });
  }
}
