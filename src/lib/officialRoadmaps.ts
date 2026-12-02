export interface RoadmapNodeTopic {
  name: string;
  description: string;
  priority: 'Core' | 'Recommended' | 'Advanced';
  keywords: string[];
  docUrl?: string;
}

export interface RoadmapStage {
  stageNumber: number;
  stageTitle: string;
  phaseLabel: string;
  goal: string;
  topics: RoadmapNodeTopic[];
}

export interface OfficialRoleRoadmap {
  id: string;
  roleLabel: string;
  officialRefUrl: string;
  overview: string;
  stages: RoadmapStage[];
}

export const OFFICIAL_ROLE_ROADMAPS: Record<string, OfficialRoleRoadmap> = {
  'full-stack': {
    id: 'full-stack',
    roleLabel: 'Full Stack Developer',
    officialRefUrl: 'https://roadmap.sh/full-stack',
    overview: 'End-to-end engineering progression from web fundamentals and React/Next.js interfaces to Node.js/REST backends, relational/NoSQL databases, Redis caching, Docker, and cloud CI/CD.',
    stages: [
      {
        stageNumber: 1,
        stageTitle: 'Frontend Foundations & Web Standards',
        phaseLabel: 'Stage 1: Client Core',
        goal: 'Master semantic HTML, responsive CSS, modern ES6+ JavaScript, Git version control, and strict TypeScript.',
        topics: [
          { name: 'HTML5, CSS3 & Tailwind CSS', description: 'Semantic accessibility, Flexbox/Grid, responsive layouts, and utility-first styling.', priority: 'Core', keywords: ['html', 'css', 'tailwind'], docUrl: 'https://developer.mozilla.org/en-US/docs/Web' },
          { name: 'JavaScript (ES6+) & DOM Mechanics', description: 'Closures, event loop, Promises/async-await, Fetch API, and browser rendering.', priority: 'Core', keywords: ['javascript', 'js', 'es6'], docUrl: 'https://javascript.info/' },
          { name: 'TypeScript & Git/GitHub Workflows', description: 'Strict interfaces, generics, branching, PR code reviews, and merge conflict resolution.', priority: 'Core', keywords: ['typescript', 'git', 'github'], docUrl: 'https://www.typescriptlang.org/docs/' }
        ]
      },
      {
        stageNumber: 2,
        stageTitle: 'Modern UI Frameworks & SSR Architecture',
        phaseLabel: 'Stage 2: Interactive Frontend',
        goal: 'Build production SPAs and server-rendered web apps with React, Next.js, and predictable state management.',
        topics: [
          { name: 'React 18+ Hooks & Component Patterns', description: 'State/effect lifecycle, custom hooks, memoization, and accessible component design.', priority: 'Core', keywords: ['react'], docUrl: 'https://react.dev/learn' },
          { name: 'Next.js App Router & Server Rendering', description: 'SSR/SSG/ISR, Server Components, API routes, SEO metadata, and Core Web Vitals.', priority: 'Recommended', keywords: ['next', 'nextjs'], docUrl: 'https://nextjs.org/docs' },
          { name: 'Client & Server State (TanStack Query / Zustand)', description: 'Request caching, optimistic mutations, and clean decoupled stores.', priority: 'Recommended', keywords: ['redux', 'zustand', 'query'], docUrl: 'https://tanstack.com/query/latest' }
        ]
      },
      {
        stageNumber: 3,
        stageTitle: 'Backend APIs, Auth & Database Persistence',
        phaseLabel: 'Stage 3: Server & Data',
        goal: 'Design secure RESTful/GraphQL APIs, manage relational & document databases, and harden authentication.',
        topics: [
          { name: 'Node.js, Express / Fastify & REST APIs', description: 'Routing, validation (Zod), error middleware, rate limiting, and OpenAPI specs.', priority: 'Core', keywords: ['node', 'express', 'api', 'rest', 'backend'], docUrl: 'https://nodejs.org/en/docs' },
          { name: 'PostgreSQL & MongoDB Data Modeling', description: 'Schema normalization, B-tree indexing, joins, aggregations, and ORMs (Prisma/Mongoose).', priority: 'Core', keywords: ['sql', 'postgres', 'postgresql', 'mysql', 'mongo', 'mongodb', 'prisma'], docUrl: 'https://www.postgresql.org/docs/' },
          { name: 'Authentication & Web Security (JWT / OAuth2 / OWASP)', description: 'HttpOnly cookies, password hashing (bcrypt), RBAC, CORS, and XSS/CSRF defense.', priority: 'Core', keywords: ['jwt', 'oauth', 'auth', 'security'], docUrl: 'https://owasp.org/www-project-top-ten/' }
        ]
      },
      {
        stageNumber: 4,
        stageTitle: 'Caching, Containers, CI/CD & Cloud Scale',
        phaseLabel: 'Stage 4: Production & DevOps',
        goal: 'Achieve sub-50ms responses with Redis, containerize services with Docker, and automate cloud releases.',
        topics: [
          { name: 'Redis Caching & Background Queues', description: 'Cache-aside pattern, TTL strategies, session storage, and async job workers (BullMQ).', priority: 'Recommended', keywords: ['redis', 'bullmq', 'kafka', 'queue'], docUrl: 'https://redis.io/docs/' },
          { name: 'Docker Containerization & GitHub Actions CI/CD', description: 'Multi-stage Dockerfiles, Compose stacks, automated unit/E2E testing, and zero-downtime deploys.', priority: 'Core', keywords: ['docker', 'ci/cd', 'github actions', 'kubernetes'], docUrl: 'https://docs.docker.com/' },
          { name: 'Cloud Hosting & Observability (AWS / Vercel / Monitoring)', description: 'S3 object storage, reverse proxies (Nginx), structured logging, and error alerting.', priority: 'Advanced', keywords: ['aws', 'vercel', 'cloud', 'nginx'], docUrl: 'https://aws.amazon.com/getting-started/' }
        ]
      }
    ]
  },
  'frontend': {
    id: 'frontend',
    roleLabel: 'Frontend Developer',
    officialRefUrl: 'https://roadmap.sh/frontend',
    overview: 'Comprehensive client-side engineering path covering browser internals, modern CSS, TypeScript, React/Next.js, automated UI testing, and web performance.',
    stages: [
      {
        stageNumber: 1,
        stageTitle: 'Internet, HTML, CSS & Accessibility',
        phaseLabel: 'Stage 1: Web Core',
        goal: 'Understand HTTP/DNS, semantic markup, modern layout engines, and WCAG accessibility.',
        topics: [
          { name: 'How Browsers Work & HTTP/DNS', description: 'DOM/CSSOM tree, critical rendering path, CORS, and browser storage.', priority: 'Core', keywords: ['html', 'http', 'dns', 'browser'] },
          { name: 'Modern CSS (Grid, Flexbox, Tailwind CSS)', description: 'Responsive design tokens, animations, container queries, and dark/light theming.', priority: 'Core', keywords: ['css', 'tailwind', 'sass'] }
        ]
      },
      {
        stageNumber: 2,
        stageTitle: 'JavaScript & TypeScript Mastery',
        phaseLabel: 'Stage 2: Language & Types',
        goal: 'Write bug-free asynchronous code with strict TypeScript types and modern bundler tooling.',
        topics: [
          { name: 'JavaScript Event Loop, Closures & Async', description: 'Prototypes, strict mode, Promises, Web Workers, and memory profiling.', priority: 'Core', keywords: ['javascript', 'js'] },
          { name: 'TypeScript Strict Typing', description: 'Generics, utility types, discriminated unions, and API schema typing.', priority: 'Core', keywords: ['typescript'] }
        ]
      },
      {
        stageNumber: 3,
        stageTitle: 'React / Next.js, State & Testing',
        phaseLabel: 'Stage 3: Frameworks & Quality',
        goal: 'Architect large component systems with automated unit, integration, and end-to-end tests.',
        topics: [
          { name: 'React 18+ & Next.js App Router', description: 'Custom hooks, Server Components, suspense streaming, and route code-splitting.', priority: 'Core', keywords: ['react', 'next', 'nextjs'] },
          { name: 'Vitest, React Testing Library & Playwright', description: 'Component behavior testing, API mocking (MSW), and cross-browser E2E flows.', priority: 'Recommended', keywords: ['jest', 'vitest', 'playwright', 'cypress', 'testing'] },
          { name: 'Core Web Vitals & Security', description: 'Optimizing LCP/CLS/INP, CSP headers, and sanitizing user-generated content.', priority: 'Advanced', keywords: ['lighthouse', 'performance', 'vite', 'webpack'] }
        ]
      }
    ]
  },
  'backend': {
    id: 'backend',
    roleLabel: 'Backend Developer',
    officialRefUrl: 'https://roadmap.sh/backend',
    overview: 'Server-side architecture path from OS networking and relational databases to distributed caching, message brokers, API security, and scaling.',
    stages: [
      {
        stageNumber: 1,
        stageTitle: 'OS, Networking & Core Runtime',
        phaseLabel: 'Stage 1: Foundations',
        goal: 'Master your primary backend language, Linux processes, HTTP/2, and Git workflows.',
        topics: [
          { name: 'Language Mastery (Node.js / Go / Java / Python)', description: 'Concurrency, memory management, package ecosystems, and async I/O.', priority: 'Core', keywords: ['node', 'go', 'java', 'python', 'spring', 'fastapi'] },
          { name: 'OS, Linux & Network Protocols (TCP/HTTP/gRPC)', description: 'Sockets, threads vs event loops, REST semantics, and TLS.', priority: 'Core', keywords: ['linux', 'http', 'grpc', 'rest'] }
        ]
      },
      {
        stageNumber: 2,
        stageTitle: 'Databases, Indexing & Caching',
        phaseLabel: 'Stage 2: Data Layer',
        goal: 'Design high-throughput persistence layers with query optimization and in-memory caching.',
        topics: [
          { name: 'Relational DBs (PostgreSQL/MySQL) & Indexing', description: 'ACID transactions, isolation levels, B-Tree indexes, and EXPLAIN ANALYZE.', priority: 'Core', keywords: ['sql', 'postgres', 'mysql', 'database'] },
          { name: 'NoSQL & Redis Caching Patterns', description: 'MongoDB/DynamoDB modeling, Cache-Aside, Write-Through, and eviction policies.', priority: 'Core', keywords: ['redis', 'mongo', 'mongodb', 'dynamodb'] }
        ]
      },
      {
        stageNumber: 3,
        stageTitle: 'API Security, Async Messaging & Scaling',
        phaseLabel: 'Stage 3: Distributed Systems',
        goal: 'Build resilient APIs with rate limiting, message queues, containers, and observability.',
        topics: [
          { name: 'Auth (OAuth2/JWT), Rate Limiting & API Gateways', description: 'Token bucket throttling, zero-trust RBAC, and reverse proxy load balancing.', priority: 'Core', keywords: ['jwt', 'oauth', 'nginx', 'auth'] },
          { name: 'Message Brokers (Kafka / RabbitMQ) & Microservices', description: 'Event-driven processing, idempotent consumers, and dead-letter queues.', priority: 'Recommended', keywords: ['kafka', 'rabbitmq', 'sqs', 'microservices'] },
          { name: 'Docker, CI/CD & Monitoring', description: 'Containerized releases, Prometheus metrics, and structured distributed tracing.', priority: 'Advanced', keywords: ['docker', 'kubernetes', 'ci/cd', 'prometheus'] }
        ]
      }
    ]
  },
  'ai-ml': {
    id: 'ai-ml',
    roleLabel: 'AI / Machine Learning Engineer',
    officialRefUrl: 'https://roadmap.sh/ai-data-scientist',
    overview: 'Complete path from Python, mathematics, and data engineering to classical ML, PyTorch deep learning, Transformers/LLMs, RAG, and production MLOps.',
    stages: [
      {
        stageNumber: 1,
        stageTitle: 'Python, Mathematics & Data Engineering',
        phaseLabel: 'Stage 1: Quantitative Core',
        goal: 'Build fluency in Python scientific computing, linear algebra, probability, and SQL.',
        topics: [
          { name: 'Linear Algebra, Calculus & Statistics', description: 'Vectors/matrices, gradients, Bayes theorem, distributions, and hypothesis testing.', priority: 'Core', keywords: ['math', 'statistics', 'linear algebra'] },
          { name: 'Python, NumPy, Pandas & SQL', description: 'Vectorized array ops, ETL data cleaning, feature engineering, and exploratory data analysis.', priority: 'Core', keywords: ['python', 'numpy', 'pandas', 'sql'] }
        ]
      },
      {
        stageNumber: 2,
        stageTitle: 'Supervised & Unsupervised Machine Learning',
        phaseLabel: 'Stage 2: Classical ML',
        goal: 'Train, tune, and benchmark regression, classification, and ensemble models with rigorous validation.',
        topics: [
          { name: 'Scikit-Learn, XGBoost & LightGBM', description: 'Bias-variance tradeoff, cross-validation, regularization, ROC-AUC, and hyperparameter tuning.', priority: 'Core', keywords: ['scikit', 'xgboost', 'ml', 'machine learning'] }
        ]
      },
      {
        stageNumber: 3,
        stageTitle: 'Deep Learning, Transformers & LLMs',
        phaseLabel: 'Stage 3: Neural Architectures',
        goal: 'Architect neural networks in PyTorch and build modern Generative AI / RAG applications.',
        topics: [
          { name: 'PyTorch / TensorFlow & Deep Neural Networks', description: 'Backpropagation, CNNs, attention mechanisms, and fine-tuning pretrained checkpoints.', priority: 'Core', keywords: ['pytorch', 'tensorflow', 'deep learning', 'neural'] },
          { name: 'LLMs, Embeddings, Vector DBs & RAG', description: 'Semantic chunking, hybrid retrieval (Pinecone/Qdrant/FAISS), prompt evals, and guardrails.', priority: 'Recommended', keywords: ['llm', 'rag', 'langchain', 'openai', 'gemini', 'vector'] }
        ]
      },
      {
        stageNumber: 4,
        stageTitle: 'MLOps & Scalable Model Serving',
        phaseLabel: 'Stage 4: Production AI',
        goal: 'Serve low-latency inference APIs with Docker, experiment tracking, and drift monitoring.',
        topics: [
          { name: 'FastAPI, Docker, MLflow & Model Quantization', description: 'Serving quantized endpoints, batching, GPU utilization, and model evaluation pipelines.', priority: 'Advanced', keywords: ['fastapi', 'docker', 'mlflow', 'mlops', 'kubernetes'] }
        ]
      }
    ]
  },
  'agentic-ai': {
    id: 'agentic-ai',
    roleLabel: 'Agentic AI & LLM Engineer',
    officialRefUrl: 'https://roadmap.sh/ai-agents',
    overview: 'Modern applied AI engineering roadmap covering foundation models, structured tool calling, RAG knowledge bases, multi-agent orchestration, evaluations, and safe deployment.',
    stages: [
      {
        stageNumber: 1,
        stageTitle: 'LLM Foundations & Structured Tool Calling',
        phaseLabel: 'Stage 1: Agent Core',
        goal: 'Master LLM APIs, strict JSON schema outputs, function calling, and streaming UX.',
        topics: [
          { name: 'Python / TypeScript SDKs & Prompt Engineering', description: 'System instructions, few-shot grounding, context management, and token optimization.', priority: 'Core', keywords: ['python', 'typescript', 'llm', 'gemini', 'openai', 'prompt'] },
          { name: 'Function Calling & MCP (Model Context Protocol)', description: 'Schema-validated tool definitions, retry loops, and external API integrations.', priority: 'Core', keywords: ['mcp', 'tools', 'agents', 'agentic'] }
        ]
      },
      {
        stageNumber: 2,
        stageTitle: 'RAG, Memory & Multi-Agent Workflows',
        phaseLabel: 'Stage 2: Reasoning & Retrieval',
        goal: 'Implement hybrid vector retrieval, conversational memory, and stateful agent graphs.',
        topics: [
          { name: 'Hybrid RAG & Vector Databases', description: 'Embeddings, semantic + BM25 search, reranking, and citation verification.', priority: 'Core', keywords: ['rag', 'vector', 'pinecone', 'qdrant', 'embeddings'] },
          { name: 'Agentic Orchestration (LangGraph / CrewAI / Workflows)', description: 'Planner-executor loops, human-in-the-loop checkpoints, and parallel subagents.', priority: 'Recommended', keywords: ['langgraph', 'langchain', 'crewai', 'workflow'] }
        ]
      },
      {
        stageNumber: 3,
        stageTitle: 'Evals, Guardrails & Production Observability',
        phaseLabel: 'Stage 3: Production Reliability',
        goal: 'Eliminate hallucinations with automated evaluation benchmarks, cost tracking, and safety checks.',
        topics: [
          { name: 'LLM Evaluations, Tracing & Latency Optimization', description: 'Golden dataset evals, prompt injection defense, semantic caching, and token telemetry.', priority: 'Advanced', keywords: ['evals', 'langsmith', 'arize', 'docker', 'fastapi'] }
        ]
      }
    ]
  },
  'devops': {
    id: 'devops',
    roleLabel: 'DevOps & Cloud Engineer',
    officialRefUrl: 'https://roadmap.sh/devops',
    overview: 'Industry-standard cloud infrastructure path covering Linux, networking, Docker, Kubernetes, Terraform IaC, GitOps CI/CD, and SRE observability.',
    stages: [
      {
        stageNumber: 1,
        stageTitle: 'Linux, Networking & Scripting',
        phaseLabel: 'Stage 1: Systems Core',
        goal: 'Automate OS administration and debug DNS, TLS, routing, and firewall issues.',
        topics: [
          { name: 'Linux Administration & Bash/Python Automation', description: 'Systemd, permissions, cgroups/namespaces, process profiling, and shell scripting.', priority: 'Core', keywords: ['linux', 'bash', 'shell', 'python'] },
          { name: 'Networking, DNS, HTTP/TLS & Firewalls', description: 'TCP/IP, subnetting, reverse proxies (Nginx), VPNs, and SSL termination.', priority: 'Core', keywords: ['nginx', 'networking', 'dns', 'tls'] }
        ]
      },
      {
        stageNumber: 2,
        stageTitle: 'Containers, Orchestration & Cloud IaC',
        phaseLabel: 'Stage 2: Cloud Native',
        goal: 'Run resilient containerized workloads on Kubernetes provisioned declaratively with Terraform.',
        topics: [
          { name: 'Docker & Kubernetes (Pods, Ingress, Helm)', description: 'Multi-stage builds, HPA autoscaling, readiness probes, and zero-downtime rollouts.', priority: 'Core', keywords: ['docker', 'kubernetes', 'k8s', 'helm'] },
          { name: 'Terraform IaC & AWS / GCP / Azure Cloud', description: 'VPC subnets, IAM least-privilege, remote state locking, and managed clusters.', priority: 'Core', keywords: ['terraform', 'aws', 'gcp', 'azure', 'cloud'] }
        ]
      },
      {
        stageNumber: 3,
        stageTitle: 'CI/CD GitOps & SRE Observability',
        phaseLabel: 'Stage 3: Automation & Reliability',
        goal: 'Automate delivery pipelines and establish Golden Signal monitoring & alerting.',
        topics: [
          { name: 'GitHub Actions / GitLab CI & ArgoCD', description: 'Automated testing, Trivy container security scans, canary & blue-green deployments.', priority: 'Core', keywords: ['ci/cd', 'github actions', 'argocd', 'jenkins'] },
          { name: 'Prometheus, Grafana & OpenTelemetry', description: 'SLO/SLI alerting, P99 latency dashboards, centralized logs, and incident runbooks.', priority: 'Recommended', keywords: ['prometheus', 'grafana', 'opentelemetry', 'monitoring'] }
        ]
      }
    ]
  },
  'system-design': {
    id: 'system-design',
    roleLabel: 'System Design & Software Architect',
    officialRefUrl: 'https://roadmap.sh/system-design',
    overview: 'High-scale distributed systems architecture covering edge CDNs, L4/L7 load balancing, API gateways, Redis caching, Kafka event streams, database sharding, and SRE resilience.',
    stages: [
      {
        stageNumber: 1,
        stageTitle: 'Edge Routing, Load Balancing & API Gateways',
        phaseLabel: 'Stage 1: Ingress & Traffic',
        goal: 'Handle millions of concurrent connections cleanly before requests hit application compute.',
        topics: [
          { name: 'DNS, Anycast & Global CDN Caching', description: 'GeoDNS failover, Cloudflare/CloudFront edge caching, and TLS termination.', priority: 'Core', keywords: ['cdn', 'dns', 'cloudflare', 'cloudfront'] },
          { name: 'L4/L7 Load Balancers & Rate Limiting', description: 'Consistent hashing, Nginx/Envoy, Token Bucket & Sliding Window throttling.', priority: 'Core', keywords: ['nginx', 'load balancer', 'api gateway', 'envoy'] }
        ]
      },
      {
        stageNumber: 2,
        stageTitle: 'Distributed Caching, Queues & Persistence',
        phaseLabel: 'Stage 2: Data & Async Scale',
        goal: 'Eliminate bottlenecks with Redis clusters, asynchronous event buses, and horizontal sharding.',
        topics: [
          { name: 'Redis Cluster & Cache Stampede Prevention', description: 'Cache-aside, write-through, Bloom filters, and LRU eviction.', priority: 'Core', keywords: ['redis', 'memcached', 'caching'] },
          { name: 'Kafka Event Streams & Saga Pattern', description: 'Partitions, consumer groups, DLQs, idempotency keys, and CQRS.', priority: 'Recommended', keywords: ['kafka', 'rabbitmq', 'event'] },
          { name: 'Replication, Sharding & CAP Theorem', description: 'Master-replica read scaling, consistent hash sharding, and ACID vs BASE trade-offs.', priority: 'Core', keywords: ['sharding', 'postgres', 'cassandra', 'mongodb', 'sql'] }
        ]
      },
      {
        stageNumber: 3,
        stageTitle: 'Fault Tolerance & Distributed Observability',
        phaseLabel: 'Stage 3: High Availability',
        goal: 'Prevent cascading outages and trace requests across microservices.',
        topics: [
          { name: 'Circuit Breakers, Bulkheads & OpenTelemetry', description: 'Exponential backoff with jitter, P99 SLO monitoring, and distributed tracing.', priority: 'Advanced', keywords: ['prometheus', 'grafana', 'opentelemetry', 'circuit breaker'] }
        ]
      }
    ]
  },
  'data-analyst': {
    id: 'data-analyst',
    roleLabel: 'Data Analyst',
    officialRefUrl: 'https://roadmap.sh/data-analyst',
    overview: 'Practical analytics path covering statistical foundations, advanced SQL querying, Python/Excel data cleaning, BI dashboards (Power BI / Tableau), and A/B experimentation.',
    stages: [
      {
        stageNumber: 1,
        stageTitle: 'Spreadsheets, Statistics & SQL Mastery',
        phaseLabel: 'Stage 1: Query & Math Core',
        goal: 'Extract, join, aggregate, and test business metrics cleanly from warehouse tables.',
        topics: [
          { name: 'SQL (Joins, Window Functions, CTEs)', description: 'RANK, PARTITION BY, query optimization, and BigQuery/Snowflake analytics.', priority: 'Core', keywords: ['sql', 'postgres', 'mysql', 'snowflake', 'bigquery'] },
          { name: 'Excel & Applied Business Statistics', description: 'Pivot tables, hypothesis testing, confidence intervals, and cohort analysis.', priority: 'Core', keywords: ['excel', 'statistics', 'analytics'] }
        ]
      },
      {
        stageNumber: 2,
        stageTitle: 'Python Analytics & BI Dashboards',
        phaseLabel: 'Stage 2: Visualization & Insights',
        goal: 'Automate data cleaning in Python and build executive KPI dashboards.',
        topics: [
          { name: 'Python (Pandas / NumPy / Matplotlib)', description: 'Data transformation scripts, anomaly detection, and funnel analysis.', priority: 'Recommended', keywords: ['python', 'pandas', 'numpy'] },
          { name: 'Power BI / Tableau & Data Storytelling', description: 'DAX formulas, interactive KPI drill-downs, and A/B test readouts.', priority: 'Core', keywords: ['power bi', 'tableau', 'looker', 'dashboard'] }
        ]
      }
    ]
  }
};

/**
 * Matches any target role string to the closest real-world official roadmap track,
 * while preserving the user's exact target role name in the UI.
 */
export function matchOfficialRoadmap(roleInput?: string): OfficialRoleRoadmap {
  const r = (roleInput || '').toLowerCase().trim();

  if (r.includes('system design') || r.includes('architect')) {
    return OFFICIAL_ROLE_ROADMAPS['system-design'];
  }
  if (r.includes('agentic') || r.includes('generative ai') || r.includes('gen ai') || r.includes('llm')) {
    return OFFICIAL_ROLE_ROADMAPS['agentic-ai'];
  }
  if (r.includes('ai') || r.includes('ml') || r.includes('machine learning') || r.includes('data scien')) {
    return OFFICIAL_ROLE_ROADMAPS['ai-ml'];
  }
  if (r.includes('data analyst') || r.includes('business analyst') || r.includes('analytics')) {
    return OFFICIAL_ROLE_ROADMAPS['data-analyst'];
  }
  if (r.includes('devops') || r.includes('cloud') || r.includes('sre') || r.includes('platform engineer')) {
    return OFFICIAL_ROLE_ROADMAPS['devops'];
  }
  if (r.includes('front') || r.includes('react') || r.includes('ui developer') || r.includes('angular') || r.includes('vue')) {
    return OFFICIAL_ROLE_ROADMAPS['frontend'];
  }
  if (r.includes('back') || r.includes('api') || r.includes('java') || r.includes('golang') || r.includes('django')) {
    return OFFICIAL_ROLE_ROADMAPS['backend'];
  }
  return OFFICIAL_ROLE_ROADMAPS['full-stack'];
}
