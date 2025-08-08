import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

// comment by me - Initialize the Resend email client
const resendClient = new Resend(Deno.env.get("RESEND_PUBLIC_KEY") ?? "invalid_key");

// comment by me - CORS headers for allowing all origins
const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ConfirmationEmailRequest {
  name: string;
  email: string;
  industry: string;
}

// comment by me - This function generates AI-based personalized email content
async function generatePersonalizedContent(name: string, industry: string): Promise<string> {
  try {
    console.log("Generating AI email content..."); // comment by me - Logging AI generation start

    const requestPayload = {
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are an expert at writing exciting, personalized welcome emails for an innovation community. Create super short, energetic content that gets people excited about revolutionizing their industry. Keep it under 150 words total.",
        },
        {
          role: "user",
          content: `Create a personalized welcome email for ${name} who works in the ${industry} industry. Focus on how this innovation community will help them revolutionize their specific industry. Be enthusiastic and inspiring. Include industry-specific opportunities and innovations they could be part of.`,
        },
      ],
      temperature: 0.8,
      max_tokens: 200,
    };

    // comment by me - Calling OpenAI API
    const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("OPENAI_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestPayload),
    });

    const result = await aiResponse.json();
    console.log("AI Response:", result); // comment by me - Log the AI output

    return result?.choices?.[0]?.message?.content as string;
  } catch (err) {
    console.error("AI content generation failed:", err); // comment by me - Fallback to static message if AI fails

    // comment by me - Default fallback email text
    return `Hi ${name}! 🚀 Welcome to our innovation community! We're thrilled to have someone from the ${industry} industry join us. Get ready to discover cutting-edge insights, connect with fellow innovators, and unlock new opportunities that will transform how you work. This is just the beginning of your innovation journey!`;
  }
}

// comment by me - This is the main HTTP handler function
async function handler(req: Request): Promise<Response> {
  // comment by me - Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { name, email, industry }: ConfirmationEmailRequest = await req.json();
    console.log(`Preparing personalized email for ${name} in ${industry} industry`); // comment by me - Log incoming request

    // comment by me - Get AI-generated message
    const personalizedMessage = await generatePersonalizedContent(name, industry);

    // comment by me - Construct email payload
    const emailPayload = {
      from: "Innovation Community <testing-email@lovable.dev>",
      to: [email],
      subject: `Welcome to the Innovation Revolution, ${name}! 🚀`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #333; margin-bottom: 10px;">🚀 Welcome to the Innovation Revolution!</h1>
          </div>
          <div style="background: linear-gradient(135deg, #667eea, #764ba2); padding: 30px; border-radius: 10px; color: white; margin-bottom: 30px;">
            <div style="font-size: 18px; line-height: 1.6;">
              ${personalizedMessage.replace(/\n/g, "<br>")}
            </div>
          </div>
          <div style="background: #f8f9fa; padding: 25px; border-radius: 8px; margin-bottom: 25px;">
            <h3 style="color: #333; margin-top: 0;">What's Next?</h3>
            <ul style="color: #666; line-height: 1.6;">
              <li>🎯 <strong>Exclusive insights</strong> tailored to ${industry}</li>
              <li>💡 <strong>Early access</strong> to industry-changing innovations</li>
              <li>🤝 <strong>Connect</strong> with ${industry} leaders and visionaries</li>
              <li>📈 <strong>Transform your approach</strong> to ${industry} challenges</li>
            </ul>
          </div>
          <div style="text-align: center; padding: 20px 0; border-top: 1px solid #eee;">
            <p style="color: #666; margin: 0;">
              Ready to revolutionize ${industry}?<br>
              <strong>The Innovation Community Team</strong>
            </p>
          </div>
        </div>
      `,
    };

    // comment by me - Send the email using Resend API
    const sendResult = await resendClient.emails.send(emailPayload);
    console.log("Email sent successfully:", sendResult);

    // comment by me - Successful response
    return new Response(JSON.stringify({ success: true, emailId: sendResult.data?.id }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (err: any) {
    console.error("Error in send-confirmation:", err);
    // comment by me - Error response
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
}

// comment by me - Start the HTTP server
serve(handler);
