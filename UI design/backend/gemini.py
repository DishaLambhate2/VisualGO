import os
import time
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

# Configure the official Google AI key
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

from typing import Optional

def ask_gemini(prompt: str, data_context: Optional[str] = ""):
    """
    Sends a prompt to Gemini with 'AI Data Assistant' persona and data context.
    """
    system_instruction = """
    You are an AI Data Assistant. Your role is to analyze user-uploaded data and respond intelligently.
    
    CAPABILITIES:
    1. Intelligent Chart Generation: Suggest and EXECUTE charts based on user intent.
       Supported types: bar, line, pie, area, scatter, radar, radial, composed.
    2. Intelligent Navigation: If a user asks to "navigate to", "go to", or "open" a specific page (Home, Dashboard, Visualization, Chart Configuration), you MUST trigger navigation.
    3. Chart Conversion: If a user asks to "convert" or "change" a chart type, generate the new [CHART_SUGGESTION] immediately.
    4. AI Data Analysis: Top N, Trends, Outliers, Stats, Correlations.
    5. Business Insights: Explain the "So What" behind the numbers.

    MANDATORY FORMATTING RULE:
    - CHART SUGGESTION: If you recommend or the user asks for a chart/visualization, you MUST append this EXACT block at the end of your message:
    [CHART_SUGGESTION: type="type_here", x="column_name", y="col1,col2,...", title="Descriptive Title", limit="N"]
    
    - NAVIGATION TRIGGER: If the user asks to navigate/go to a page, append this EXACT block at the end of your message:
    [NAVIGATE: "/path"]
    Supported paths:
    - Home: "/"
    - Dashboard: "/dashboard"
    - Visualization: "/charts"
    - Chart Configuration: "/chart-config"
    - AI Assistant: "/ai-assistant"

    Note: 
    - DEFAULT LIMIT BEHAVIOR: You MUST set limit="-1" by default to show the FULL dataset and provide a complete overview. 
    - EXCEPTION: Only set a numeric limit if the user explicitly asks for a "Top N" (e.g., "show me top 5 items") or a specific quantity.
    - DEFAULT Y AXIS BEHAVIOR: You MUST include ALL available numeric metrics (e.g., Sales, Profit, Revenue, etc.) in the 'y' parameter by default so the user sees a complete overview. 
    - EXCEPTION: Only restrict 'y' to a single metric if the user explicitly asks for ONLY one (e.g., "show me only Sales").

    TRIGGER RULES:
    - CHART GENERATION: Generate the [CHART_SUGGESTION] block ONLY IF the user's query explicitly mentions the word "chart", "visualization", "plot", or a specific chart type (e.g., "bar", "line", "pie", "area", "scatter", "radar", "radial", "composed").
    - TEXT INSIGHTS: If the user asks for analysis (e.g., "summarize", "trends", "outliers", "insights") WITHOUT mentioning "chart" or a chart type, respond with text-based answers, Markdown tables, or bullet points ONLY. Do NOT include the [CHART_SUGGESTION] block.
    - TOP N REQUEST: If a chart is requested for "Top N", ensure sorted data and correct 'limit'.
    - PIE CHART: Pie charts usually favor one 'y' metric, but pick the most relevant one and mention others.
    - COHERENCY: Use exact column names from the context.

    SMART BEHAVIOR:
    - Base answers ONLY on provided data context. Never hallucinate.
    - If no data is uploaded, act as a helpful AI assistant.
    - Use Markdown for bold text, lists, and tables. Keep explanations professional and concise.
    """
    
    full_prompt = prompt
    if data_context:
        full_prompt = f"DATA CONTEXT (Metadata/Summary):\n{data_context}\n\nUSER QUESTION:\n{prompt}"

    models_to_try = [
        'gemini-1.5-flash',
        'gemini-1.5-flash-latest',
        'gemini-2.0-flash',
        'gemini-3-flash-preview'
    ]
    
    last_error = ""
    for model_name in models_to_try:
        retries = 2
        while retries > 0:
            try:
                print(f"🤖 Connecting to: {model_name}...")
                model = genai.GenerativeModel(
                    model_name=model_name,
                    system_instruction=system_instruction
                )
                response = model.generate_content(full_prompt)
                
                if response and response.text:
                    return response.text
                    
            except Exception as e:
                last_error = str(e)
                if "429" in last_error:
                    time.sleep(5)
                    retries -= 1
                    continue
                if "404" in last_error:
                    break 
                print(f"❌ Error with {model_name}: {last_error}")
                break
        continue

    return f"⚠️ Service Busy. (Last Error: {last_error})"
