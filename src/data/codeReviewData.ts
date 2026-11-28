export interface CodeBug {
  id: string
  lineNumber: number
  ruleId: string
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info'
  category: 'API Keys & Secrets' | 'Hardcoded Passwords' | 'Injection & Unsafe Execution' | 'Configuration'
  title: string
  description: string
  impact: string
  suggestedFix: string
  fixedCodeSnippet?: string
  tool: string
}

export interface ReviewFile {
  id: string
  path: string
  displayName: string
  language: string
  issuesCount: number
  hasIssues: boolean
  highestSeverity: 'critical' | 'high' | 'medium' | 'low' | 'info' | 'clean'
  content: string
  bugs: CodeBug[]
}

export const SAMPLE_REVIEW_FILES: ReviewFile[] = [
  {
    id: 'app-tsx',
    path: 'safevibe-main/App.tsx',
    displayName: 'App.tsx',
    language: 'typescript',
    issuesCount: 1,
    hasIssues: true,
    highestSeverity: 'high',
    content: `import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { ScanView } from './pages/ScanView';

// Production analytics endpoint initialization
const ANALYTICS_SECRET_KEY = "sk_live_9948291038102391029310"; // Hardcoded secret

export default function App() {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    // Send telemetry with secret key directly over HTTP header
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
        <Route path="/" element={<Dashboard />} />
        <Route path="/scan" element={<ScanView />} />
      </Routes>
    </BrowserRouter>
  );
}`,
    bugs: [
      {
        id: 'bug-app-1',
        lineNumber: 7,
        ruleId: 'SEC-TOKEN-001',
        severity: 'high',
        category: 'API Keys & Secrets',
        title: 'Hardcoded Production Secret Key',
        description: 'Exposed live API key constant "sk_live_9948..." hardcoded into client-side bundle.',
        impact: 'Malicious actors can extract this token by inspecting the frontend JavaScript bundle and misuse analytics quota or backend endpoints.',
        suggestedFix: 'Extract token into environment variable VITE_ANALYTICS_KEY or proxy requests through a secure server-side endpoint.',
        fixedCodeSnippet: `const ANALYTICS_SECRET_KEY = import.meta.env.VITE_ANALYTICS_KEY || '';`,
        tool: 'SecretScanner v2.4'
      }
    ]
  },
  {
    id: 'codedrawer-tsx',
    path: 'safevibe-main/CodeDrawer.tsx',
    displayName: 'CodeDrawer.tsx',
    language: 'typescript',
    issuesCount: 15,
    hasIssues: true,
    highestSeverity: 'critical',
    content: `import React, { useState } from 'react';
import { X, Copy, Check, AlertTriangle } from 'lucide-react';

interface CodeDrawerProps {
  code: string;
  isOpen: boolean;
  onClose: () => void;
}

export const CodeDrawer: React.FC<CodeDrawerProps> = ({ code, isOpen, onClose }) => {
  const [authHeader, setAuthHeader] = useState("Bearer basic_auth_secret_xyz892");
  
  const handleUnsafeExec = (userInput: string) => {
    // Unsafe DOM injection without HTML sanitization
    const container = document.getElementById('preview-container');
    if (container) {
      container.innerHTML = userInput; // Cross-site scripting (XSS) risk
    }
  };

  const handleEvalExpression = (customScript: string) => {
    // Arbitrary dynamic execution
    try {
      const result = eval(customScript); // Unsafe eval usage
      return result;
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex justify-end">
      <div className="w-full max-w-2xl bg-[#0E1217] border-l border-line p-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-white">Source Review</h2>
          <button onClick={onClose} className="p-1 hover:bg-elev rounded">
            <X size={18} />
          </button>
        </div>
        <div id="preview-container" className="font-mono text-sm" />
      </div>
    </div>
  );
};`,
    bugs: [
      {
        id: 'bug-drawer-1',
        lineNumber: 11,
        ruleId: 'SEC-AUTH-003',
        severity: 'high',
        category: 'Hardcoded Passwords',
        title: 'Hardcoded Default Bearer Auth Secret',
        description: 'Hardcoded authorization token fallback found in React component default state.',
        impact: 'Permits unauthorized API requests if backend trusts static dev credentials.',
        suggestedFix: 'Fetch authorization credentials from user session context or secure cookie storage.',
        fixedCodeSnippet: `const [authHeader, setAuthHeader] = useState<string | null>(null);`,
        tool: 'Gitleaks'
      },
      {
        id: 'bug-drawer-2',
        lineNumber: 17,
        ruleId: 'SEC-XSS-002',
        severity: 'critical',
        category: 'Injection & Unsafe Execution',
        title: 'Dangerous innerHTML Injection (DOM XSS)',
        description: 'Direct assignment of unescaped userInput string to DOM element innerHTML.',
        impact: 'Enables Cross-Site Scripting (XSS) attacks allowing execution of malicious scripts in user session.',
        suggestedFix: 'Use textContent, React standard JSX binding, or sanitize with DOMPurify.',
        fixedCodeSnippet: `container.textContent = userInput;`,
        tool: 'ESLint Security Plugin'
      },
      {
        id: 'bug-drawer-3',
        lineNumber: 24,
        ruleId: 'SEC-EVAL-001',
        severity: 'critical',
        category: 'Injection & Unsafe Execution',
        title: 'Use of eval() for Dynamic Execution',
        description: 'Execution of arbitrary user-supplied string via Javascript built-in eval().',
        impact: 'Remote code execution in the client browser, potential cookie theft, and session hijacking.',
        suggestedFix: 'Avoid dynamic code execution. Parse structured data using JSON.parse().',
        fixedCodeSnippet: `const result = JSON.parse(customScript);`,
        tool: 'Bandit JS'
      }
    ]
  },
  {
    id: 'package-lock',
    path: 'safevibe-main/package-lock.json',
    displayName: 'package-lock.json',
    language: 'json',
    issuesCount: 2,
    hasIssues: true,
    highestSeverity: 'critical',
    content: `{
  "name": "safevibe-core",
  "version": "1.0.0",
  "lockfileVersion": 3,
  "packages": {
    "node_modules/twilio-mock": {
      "version": "4.12.0",
      "resolved": "https://registry.npmjs.org/twilio-mock/-/twilio-mock-4.12.0.tgz",
      "integrity": "sha512-8219...",
      "env_defaults": {
        "TWILIO_ACCOUNT_SID": "AC89301928401928401928401928401928",
        "TWILIO_AUTH_TOKEN": "twilio_live_secret_key_8891028391029310"
      }
    },
    "node_modules/legacy-auth-provider": {
      "version": "1.0.4",
      "bundled_keys": {
        "provider_backup_token": "twilio_backup_master_token_991829310293"
      }
    }
  }
}`,
    bugs: [
      {
        id: 'bug-pkg-1',
        lineNumber: 11,
        ruleId: 'SEC-TWILIO-KEY',
        severity: 'critical',
        category: 'API Keys & Secrets',
        title: 'twilio_key Exposed in Lockfile',
        description: 'Active Twilio live authentication token found committed in lockfile metadata.',
        impact: 'Attacker can send unauthorized SMS, make spoofed voice calls, and drain billing credits.',
        suggestedFix: 'Immediately revoke the Twilio Auth Token in Twilio Console and purge secret from git history.',
        fixedCodeSnippet: `"TWILIO_AUTH_TOKEN": "\${TWILIO_AUTH_TOKEN}"`,
        tool: 'SafeVibe Secret Engine'
      },
      {
        id: 'bug-pkg-2',
        lineNumber: 17,
        ruleId: 'SEC-TWILIO-BACKUP',
        severity: 'critical',
        category: 'API Keys & Secrets',
        title: 'twilio_key Backup Master Token',
        description: 'Secondary Twilio backup token found in bundled packages configuration block.',
        impact: 'Permits bypass of primary token revocation if attacker obtains secondary key.',
        suggestedFix: 'Delete bundled_keys definition and rotate key in vendor dashboard.',
        fixedCodeSnippet: `"provider_backup_token": null`,
        tool: 'SafeVibe Secret Engine'
      }
    ]
  },
  {
    id: 'queries-py',
    path: 'safevibe-main/queries.py',
    displayName: 'queries.py',
    language: 'python',
    issuesCount: 3,
    hasIssues: true,
    highestSeverity: 'critical',
    content: `import sqlite3
from typing import List, Dict, Any

def get_db_connection():
    conn = sqlite3.connect('app.db')
    conn.row_factory = sqlite3.Row
    return conn

def authenticate_user(username: str, password_hash: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    # Hardcoded bypass check
    if username == "admin" and password_hash == "master_override_pass_2026":
        return {"id": 1, "username": "admin", "role": "superadmin"}
    
    # Critical SQL Injection via formatted string
    query = f"SELECT * FROM users WHERE username = '{username}' AND password = '{password_hash}'"
    cursor.execute(query)
    user = cursor.fetchone()
    conn.close()
    return user

def list_user_orders(user_id: int):
    conn = get_db_connection()
    cursor = conn.cursor()
    # Safe parameterized query
    cursor.execute("SELECT * FROM orders WHERE user_id = ?", (user_id,))
    orders = cursor.fetchall()
    conn.close()
    return [dict(order) for order in orders]`,
    bugs: [
      {
        id: 'bug-py-1',
        lineNumber: 13,
        ruleId: 'SEC-AUTH-BYPASS',
        severity: 'critical',
        category: 'Hardcoded Passwords',
        title: 'Backdoor Master Password in Authentication Logic',
        description: 'Hardcoded credentials backdoor "master_override_pass_2026" grants instant superadmin access.',
        impact: 'Anyone with knowledge of this hardcoded password can hijack the administrator account.',
        suggestedFix: 'Remove backdoor bypass completely and rely strictly on cryptographic password hash verification.',
        fixedCodeSnippet: `# Backdoor removed`,
        tool: 'Bandit'
      },
      {
        id: 'bug-py-2',
        lineNumber: 17,
        ruleId: 'B608-SQLI',
        severity: 'critical',
        category: 'Injection & Unsafe Execution',
        title: 'SQL Injection via String Interpolation',
        description: 'SQL statement constructed dynamically with user input inside f-string without parameterization.',
        impact: 'Allows attacker to authenticate as any user via \' OR 1=1 -- or dump entire database contents.',
        suggestedFix: 'Use parameterized SQL queries: cursor.execute("SELECT * FROM users WHERE username = ? AND password = ?", (username, password_hash)).',
        fixedCodeSnippet: `cursor.execute("SELECT * FROM users WHERE username = ? AND password = ?", (username, password_hash))`,
        tool: 'Bandit B608'
      }
    ]
  },
  {
    id: 'bootstrap-stripe',
    path: 'safevibe-main/bootstrapStripeLimits.ts',
    displayName: 'bootstrapStripeLimits.ts',
    language: 'typescript',
    issuesCount: 3,
    hasIssues: true,
    highestSeverity: 'high',
    content: `import Stripe from 'stripe';

// Stripe secret test key left active
const STRIPE_SECRET = "sk_test_51Mz09182039182039182039182039182039";

export const stripeClient = new Stripe(STRIPE_SECRET, {
  apiVersion: '2023-10-16',
});

export async function createPaymentSession(amountCents: number, customerEmail: string) {
  // Insecure direct trust of client price
  const session = await stripeClient.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: 'usd',
          unit_amount: amountCents, // Unvalidated price supplied by caller
          product_data: { name: 'Pro Subscription' },
        },
        quantity: 1,
      },
    ],
    mode: 'payment',
    success_url: 'https://example.com/success',
    cancel_url: 'https://example.com/cancel',
    customer_email: customerEmail,
  });

  return session.url;
}`,
    bugs: [
      {
        id: 'bug-stripe-1',
        lineNumber: 4,
        ruleId: 'SEC-STRIPE-KEY',
        severity: 'high',
        category: 'API Keys & Secrets',
        title: 'Exposed Stripe Secret Key',
        description: 'Stripe secret key constant hardcoded into TypeScript source.',
        impact: 'Permits balance inquiries, charge manipulations, and refund triggers.',
        suggestedFix: 'Store key in process.env.STRIPE_SECRET_KEY and validate presence at startup.',
        fixedCodeSnippet: `const STRIPE_SECRET = process.env.STRIPE_SECRET_KEY!;`,
        tool: 'SafeVibe Secret Engine'
      },
      {
        id: 'bug-stripe-2',
        lineNumber: 17,
        ruleId: 'SEC-PRICE-MANIPULATION',
        severity: 'medium',
        category: 'Configuration',
        title: 'Unvalidated Price Parameter in Checkout Session',
        description: 'Unit amount is accepted directly from caller without server-side validation against product catalog.',
        impact: 'Customers could modify client payload to purchase subscriptions for $0.01.',
        suggestedFix: 'Use fixed Stripe Price IDs configured in the Stripe Dashboard instead of dynamic unit_amount.',
        fixedCodeSnippet: `price: 'price_pro_subscription_monthly',`,
        tool: 'Business Logic Auditor'
      }
    ]
  },
  {
    id: 'ai-fix-assistant-test',
    path: 'safevibe-main/AIFixAssistant.test.tsx',
    displayName: 'AIFixAssistant.test.tsx',
    language: 'typescript',
    issuesCount: 5,
    hasIssues: true,
    highestSeverity: 'medium',
    content: `import { render, screen } from '@testing-library/react';
import { AIFixAssistant } from './AIFixAssistant';

describe('AIFixAssistant', () => {
  const mockApiKey = "mock_test_token_not_for_prod";

  it('renders fix summary correctly', () => {
    render(<AIFixAssistant apiKey={mockApiKey} fixesCount={28} />);
    expect(screen.getByText('28 fixes ready')).toBeInTheDocument();
  });

  it('displays complexity level', () => {
    render(<AIFixAssistant apiKey={mockApiKey} fixesCount={28} />);
    expect(screen.getByText(/complexity levels/i)).toBeInTheDocument();
  });
});`,
    bugs: [
      {
        id: 'bug-ai-test-1',
        lineNumber: 5,
        ruleId: 'SEC-TEST-SECRET',
        severity: 'low',
        category: 'API Keys & Secrets',
        title: 'Mock Token Matching Secret Pattern',
        description: 'Test fixture uses a string format that triggers heuristic secret scanners.',
        impact: 'Increases false positives and noise in CI/CD pipeline builds.',
        suggestedFix: 'Use an explicit dummy prefix: "TEST_FIXTURE_PLACEHOLDER".',
        fixedCodeSnippet: `const mockApiKey = "TEST_FIXTURE_PLACEHOLDER";`,
        tool: 'Trivy Linter'
      }
    ]
  },
  {
    id: 'github-uploader',
    path: 'safevibe-main/GitHubUploader.tsx',
    displayName: 'GitHubUploader.tsx',
    language: 'typescript',
    issuesCount: 1,
    hasIssues: true,
    highestSeverity: 'high',
    content: `import React from 'react';

// Developer access token committed accidentally
const GITHUB_PAT = "ghp_AbCdEf1234567890ZyXwVuTsRqPoNmLkJiHg";

export const GitHubUploader: React.FC = () => {
  const fetchRepos = async () => {
    const res = await fetch('https://api.github.com/user/repos', {
      headers: {
        Authorization: \`token \${GITHUB_PAT}\`
      }
    });
    return res.json();
  };

  return (
    <button onClick={fetchRepos} className="btn btn-primary">
      Sync GitHub Repositories
    </button>
  );
};`,
    bugs: [
      {
        id: 'bug-gh-1',
        lineNumber: 4,
        ruleId: 'SEC-GITHUB-PAT',
        severity: 'high',
        category: 'API Keys & Secrets',
        title: 'Exposed GitHub Personal Access Token (PAT)',
        description: 'Valid ghp_* token found in React component.',
        impact: 'Full access to read/write private repositories associated with the token.',
        suggestedFix: 'Revoke the GitHub PAT immediately and implement OAuth 2.0 PKCE flow.',
        fixedCodeSnippet: `// Use user session OAuth token obtained via backend`,
        tool: 'GitHub Token Scanner'
      }
    ]
  },
  {
    id: 'database-types',
    path: 'safevibe-main/database.types.ts',
    displayName: 'database.types.ts',
    language: 'typescript',
    issuesCount: 2,
    hasIssues: true,
    highestSeverity: 'low',
    content: `export interface UserRecord {
  id: string;
  email: string;
  password_hash: string;
  is_admin: boolean;
  two_factor_secret?: string; // Potential security exposure in client models
  created_at: string;
}

export interface SessionData {
  token: string;
  expires_at: number;
}`,
    bugs: [
      {
        id: 'bug-db-1',
        lineNumber: 5,
        ruleId: 'INFO-SENSITIVE-FIELD',
        severity: 'info',
        category: 'Configuration',
        title: 'Sensitive 2FA Secret Field in Public Model',
        description: 'two_factor_secret is defined on the generic UserRecord which is shared with frontend interfaces.',
        impact: 'Risk of inadvertently serializing 2FA TOTP secrets in API responses to clients.',
        suggestedFix: 'Create a sanitized PublicUserRecord type omitting two_factor_secret and password_hash.',
        fixedCodeSnippet: `export type PublicUserRecord = Omit<UserRecord, 'password_hash' | 'two_factor_secret'>;`,
        tool: 'Schema Validator'
      }
    ]
  }
];

export const AI_FIX_PACK_SNIPPET = `// SafeVibe - Fix Pack 28
// Paste this into Cursor or your IDE to auto-fix your code.

// 1. gitignore-env | .gitignore:1
--- .gitignore
+++ .gitignore
@@ -1,0 +1,1 @@
+ .env
+ .env.local
+ *.secret.json

// 2. high-entropy-string | safevibe-main/App.tsx:7
--- safevibe-main/App.tsx
+++ safevibe-main/App.tsx
@@ -7,1 +7,1 @@
- const ANALYTICS_SECRET_KEY = "sk_live_9948291038102391029310";
+ const ANALYTICS_SECRET_KEY = import.meta.env.VITE_ANALYTICS_KEY || '';

// 3. sqli-queries | safevibe-main/queries.py:17
--- safevibe-main/queries.py
+++ safevibe-main/queries.py
@@ -17,2 +17,1 @@
- query = f"SELECT * FROM users WHERE username = '{username}' AND password = '{password_hash}'"
- cursor.execute(query)
+ cursor.execute("SELECT * FROM users WHERE username = ? AND password = ?", (username, password_hash))
`;
