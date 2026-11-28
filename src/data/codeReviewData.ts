export type BugSeverity = 'critical' | 'high' | 'medium' | 'low'

export type SecurityCategory =
  | 'API Keys & Secrets'
  | 'Hardcoded Passwords'
  | 'Injection & Unsafe Execution'
  | 'Configuration'

export interface CodeBug {
  id: string
  lineNumber: number
  ruleId: string
  severity: BugSeverity
  category: SecurityCategory
  title: string
  description: string
  impact: string
  suggestedFix: string
  fixedCodeSnippet?: string
}

export interface ReviewFile {
  id: string
  path: string
  displayName: string
  language: 'typescript' | 'python' | 'json'
  content: string
  bugs: CodeBug[]
}

export const SEVERITY_RANK: Record<BugSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
}

export const SAMPLE_REVIEW_FILES: ReviewFile[] = [
  {
    id: 'queries-py',
    path: 'app/db/queries.py',
    displayName: 'queries.py',
    language: 'python',
    content: `import sqlite3
from typing import Optional, Dict, Any

def get_db_connection():
    conn = sqlite3.connect('app.db')
    conn.row_factory = sqlite3.Row
    return conn

def authenticate_user(username: str, password_hash: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()

    # Temporary override check left from staging
    if username == "admin" and password_hash == "master_override_pass_2026":
        return {"id": 1, "username": "admin", "role": "superadmin"}

    # Dynamically interpolated SQL query
    query = f"SELECT * FROM users WHERE username = '{username}' AND password = '{password_hash}'"
    cursor.execute(query)
    user = cursor.fetchone()
    conn.close()
    return dict(user) if user else None

def list_user_orders(user_id: int):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM orders WHERE user_id = ?", (user_id,))
    orders = cursor.fetchall()
    conn.close()
    return [dict(order) for order in orders]`,
    bugs: [
      {
        id: 'bug-py-1',
        lineNumber: 14,
        ruleId: 'SEC-AUTH-001',
        severity: 'critical',
        category: 'Hardcoded Passwords',
        title: 'Hardcoded administrator bypass password',
        description: 'A literal override password grants immediate superadmin access without database verification.',
        impact: 'Anyone who discovers this credential in source control can take full administrative control of the application.',
        suggestedFix: 'Remove the hardcoded bypass branch and authenticate all users exclusively via verified password hashes.',
        fixedCodeSnippet: `    # Authenticate strictly through hashed database credentials`,
      },
      {
        id: 'bug-py-2',
        lineNumber: 18,
        ruleId: 'B608-SQLI',
        severity: 'critical',
        category: 'Injection & Unsafe Execution',
        title: 'SQL injection via formatted query string',
        description: 'User-controlled values are interpolated directly into a SQL statement using an f-string.',
        impact: 'An attacker can bypass authentication or extract arbitrary rows from the database using crafted input.',
        suggestedFix: 'Pass parameters separately using SQLite placeholder bindings (?).',
        fixedCodeSnippet: `    cursor.execute("SELECT * FROM users WHERE username = ? AND password = ?", (username, password_hash))`,
      },
    ],
  },
  {
    id: 'codedrawer-tsx',
    path: 'src/components/CodeDrawer.tsx',
    displayName: 'CodeDrawer.tsx',
    language: 'typescript',
    content: `import React, { useState } from 'react';
import { X } from 'lucide-react';

interface CodeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CodeDrawer: React.FC<CodeDrawerProps> = ({ isOpen, onClose }) => {
  const [authHeader] = useState("Bearer basic_auth_secret_xyz892");

  const renderPreview = (userInput: string) => {
    const container = document.getElementById('preview-container');
    if (container) {
      container.innerHTML = userInput;
    }
  };

  const evaluateRule = (expression: string) => {
    try {
      return eval(expression);
    } catch (err) {
      console.error(err);
      return null;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60">
      <div className="w-full max-w-2xl bg-[#0E1217] p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Source Preview</h2>
          <button onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div id="preview-container" data-auth={authHeader} className="font-mono text-sm" />
      </div>
    </div>
  );
};`,
    bugs: [
      {
        id: 'bug-drawer-1',
        lineNumber: 10,
        ruleId: 'SEC-AUTH-003',
        severity: 'high',
        category: 'Hardcoded Passwords',
        title: 'Hardcoded Bearer authorization token in client state',
        description: 'A static authentication header is embedded directly in frontend component state.',
        impact: 'The token is exposed to any user inspecting the browser bundle and allows unauthorized API calls.',
        suggestedFix: 'Retrieve short-lived tokens from an authenticated session instead of hardcoding secrets.',
        fixedCodeSnippet: `  const [authHeader] = useState<string | null>(null);`,
      },
      {
        id: 'bug-drawer-2',
        lineNumber: 15,
        ruleId: 'SEC-XSS-002',
        severity: 'critical',
        category: 'Injection & Unsafe Execution',
        title: 'Unsanitized innerHTML assignment (DOM XSS)',
        description: 'Raw user input is written directly to innerHTML without escaping or sanitization.',
        impact: 'Allows attackers to inject executable scripts that run in the context of the victim session.',
        suggestedFix: 'Assign plain text via textContent or render safely through React JSX.',
        fixedCodeSnippet: `      container.textContent = userInput;`,
      },
      {
        id: 'bug-drawer-3',
        lineNumber: 21,
        ruleId: 'SEC-EVAL-001',
        severity: 'critical',
        category: 'Injection & Unsafe Execution',
        title: 'Dynamic code execution using eval()',
        description: 'Untrusted string expressions are executed directly through JavaScript eval().',
        impact: 'Enables arbitrary JavaScript execution in the client browser and potential session theft.',
        suggestedFix: 'Parse structured input with JSON.parse() or use a safe expression parser.',
        fixedCodeSnippet: `      return JSON.parse(expression);`,
      },
    ],
  },
  {
    id: 'app-tsx',
    path: 'src/App.tsx',
    displayName: 'App.tsx',
    language: 'typescript',
    content: `import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { ScanView } from './pages/ScanView';

const ANALYTICS_SECRET_KEY = "sk_live_9948291038102391029310";

export default function App() {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    fetch('/api/v1/telemetry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': \`Bearer \${ANALYTICS_SECRET_KEY}\`
      },
      body: JSON.stringify({ event: 'app_mount', ts: Date.now() })
    });
    setInitialized(true);
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard ready={initialized} />} />
        <Route path="/scan" element={<ScanView />} />
      </Routes>
    </BrowserRouter>
  );
}`,
    bugs: [
      {
        id: 'bug-app-1',
        lineNumber: 6,
        ruleId: 'SEC-TOKEN-001',
        severity: 'high',
        category: 'API Keys & Secrets',
        title: 'Hardcoded live secret key in client bundle',
        description: 'A production secret token ("sk_live_...") is committed directly inside frontend source code.',
        impact: 'Anyone inspecting client assets can steal the key and abuse protected API endpoints.',
        suggestedFix: 'Move secret authentication to a server-side proxy route and rotate the exposed key.',
        fixedCodeSnippet: `const ANALYTICS_ENDPOINT = '/api/v1/telemetry'; // Authenticate on server`,
      },
    ],
  },
  {
    id: 'stripe-ts',
    path: 'src/services/stripeCheckout.ts',
    displayName: 'stripeCheckout.ts',
    language: 'typescript',
    content: `import Stripe from 'stripe';

const STRIPE_SECRET = "sk_test_51Mz09182039182039182039182039182039";

export const stripeClient = new Stripe(STRIPE_SECRET, {
  apiVersion: '2023-10-16',
});

export async function createCheckoutSession(amountCents: number, customerEmail: string) {
  const session = await stripeClient.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: 'usd',
          unit_amount: amountCents,
          product_data: { name: 'Pro Plan' },
        },
        quantity: 1,
      },
    ],
    mode: 'payment',
    success_url: 'https://app.example.com/success',
    cancel_url: 'https://app.example.com/cancel',
    customer_email: customerEmail,
  });

  return session.url;
}`,
    bugs: [
      {
        id: 'bug-stripe-1',
        lineNumber: 3,
        ruleId: 'SEC-STRIPE-KEY',
        severity: 'high',
        category: 'API Keys & Secrets',
        title: 'Exposed Stripe secret key in source file',
        description: 'Stripe API secret key is hardcoded instead of loaded from environment configuration.',
        impact: 'Unauthorized access to billing records, customer data, and refund operations.',
        suggestedFix: 'Read process.env.STRIPE_SECRET_KEY exclusively on the backend and revoke the exposed key.',
        fixedCodeSnippet: `const STRIPE_SECRET = process.env.STRIPE_SECRET_KEY ?? '';`,
      },
      {
        id: 'bug-stripe-2',
        lineNumber: 16,
        ruleId: 'SEC-PRICE-004',
        severity: 'medium',
        category: 'Configuration',
        title: 'Client-supplied price amount accepted without server lookup',
        description: 'unit_amount trusts the amountCents argument directly instead of resolving a verified catalog price.',
        impact: 'Attackers can tamper with checkout requests to pay arbitrary reduced amounts.',
        suggestedFix: 'Reference a fixed server-side Stripe Price ID from your product catalog.',
        fixedCodeSnippet: `          unit_amount: CATALOG_PRICES.PRO_MONTHLY_CENTS,`,
      },
    ],
  },
  {
    id: 'github-tsx',
    path: 'src/services/githubClient.ts',
    displayName: 'githubClient.ts',
    language: 'typescript',
    content: `const GITHUB_PAT = "ghp_AbCdEf1234567890ZyXwVuTsRqPoNmLkJiHg";

export async function fetchUserRepositories() {
  const response = await fetch('https://api.github.com/user/repos', {
    headers: {
      Authorization: \`token \${GITHUB_PAT}\`,
      Accept: 'application/vnd.github+json',
    },
  });

  if (!response.ok) {
    throw new Error(\`GitHub request failed: \${response.status}\`);
  }

  return response.json();
}`,
    bugs: [
      {
        id: 'bug-gh-1',
        lineNumber: 1,
        ruleId: 'SEC-GITHUB-PAT',
        severity: 'critical',
        category: 'API Keys & Secrets',
        title: 'Exposed GitHub Personal Access Token (PAT)',
        description: 'A personal access token matching the ghp_* format is hardcoded in the repository.',
        impact: 'Grants full read/write access to all repositories permitted by the token scope.',
        suggestedFix: 'Revoke this token immediately in GitHub settings and use per-user OAuth tokens.',
        fixedCodeSnippet: `const GITHUB_PAT = process.env.GITHUB_TOKEN ?? '';`,
      },
    ],
  },
  {
    id: 'package-lock',
    path: 'config/integrations.json',
    displayName: 'integrations.json',
    language: 'json',
    content: `{
  "service": "notifications",
  "version": "1.2.0",
  "providers": {
    "twilio": {
      "accountSid": "AC89301928401928401928401928401928",
      "authToken": "twilio_live_secret_key_8891028391029310",
      "region": "us1"
    },
    "webhook": {
      "verifySignature": false,
      "timeoutMs": 5000
    }
  }
}`,
    bugs: [
      {
        id: 'bug-cfg-1',
        lineNumber: 7,
        ruleId: 'SEC-TWILIO-KEY',
        severity: 'critical',
        category: 'API Keys & Secrets',
        title: 'Hardcoded Twilio authentication token',
        description: 'Live Twilio authToken is stored in plaintext inside a checked-in JSON config file.',
        impact: 'Attackers can trigger unauthorized SMS or voice traffic and exhaust account billing.',
        suggestedFix: 'Inject the token via secret management / environment variables and rotate it.',
        fixedCodeSnippet: `      "authToken": "\${TWILIO_AUTH_TOKEN}",`,
      },
      {
        id: 'bug-cfg-2',
        lineNumber: 11,
        ruleId: 'SEC-WEBHOOK-002',
        severity: 'medium',
        category: 'Configuration',
        title: 'Webhook signature verification disabled',
        description: 'verifySignature is set to false, allowing unauthenticated webhook payloads.',
        impact: 'External actors can forge webhook events and trigger unauthorized state transitions.',
        suggestedFix: 'Enable HMAC signature verification for all incoming webhooks.',
        fixedCodeSnippet: `      "verifySignature": true,`,
      },
    ],
  },
  {
    id: 'database-types',
    path: 'src/types/database.ts',
    displayName: 'database.ts',
    language: 'typescript',
    content: `export interface UserRecord {
  id: string;
  email: string;
  password_hash: string;
  is_admin: boolean;
  two_factor_secret?: string;
  created_at: string;
}

export interface SessionData {
  token: string;
  expires_at: number;
}`,
    bugs: [
      {
        id: 'bug-db-1',
        lineNumber: 6,
        ruleId: 'SEC-SCHEMA-005',
        severity: 'low',
        category: 'Configuration',
        title: 'Sensitive 2FA secret included in shared user model',
        description: 'two_factor_secret is exposed on the base UserRecord type shared across client modules.',
        impact: 'Increases the risk of accidentally serializing TOTP secrets in public API responses.',
        suggestedFix: 'Split sensitive authentication secrets into a server-only record type.',
        fixedCodeSnippet: `  // Store two_factor_secret in a separate server-only interface`,
      },
    ],
  },
  {
    id: 'sanitize-ts',
    path: 'src/utils/sanitize.ts',
    displayName: 'sanitize.ts',
    language: 'typescript',
    content: `const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

export function isSafeRedirectUrl(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.origin);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}`,
    bugs: [],
  },
]
