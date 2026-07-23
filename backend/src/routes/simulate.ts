// ============================================================================
// SENTIO TRADE — SIMULATE ROUTE (Demo Event Trigger)
// ============================================================================

import { Router, type Request, type Response } from 'express';
import type { ClusteringEngine } from '../services/clusteringEngine.js';
import type { ConfluenceEvaluator } from '../services/confluenceEvaluator.js';

const SIMULATED_SCENARIOS = [
  {
    name: 'TSLA EU FSD Approval',
    headlines: [
      { headline: 'Tesla Receives Full EU Regulatory Clearance for Self-Driving Beta Program', outlet: 'Reuters' },
      { headline: 'European transport authority approves Tesla autonomous driving expansion', outlet: 'Bloomberg' },
      { headline: 'Tesla FSD approved across EU, shares surge 4%', outlet: 'CNBC' },
    ],
  },
  {
    name: 'NVDA Quantum AI Chip',
    headlines: [
      { headline: 'Nvidia Unveils Next-Gen Quantum-AI Processing Architecture with Record Enterprise Orders', outlet: 'Reuters' },
      { headline: 'Nvidia hyperscaler order backlog reaches historic high', outlet: 'Bloomberg' },
      { headline: 'Tech rally accelerates on Nvidia chip benchmark results', outlet: 'Financial Times' },
    ],
  },
  {
    name: 'Fed Rate Cut Signal',
    headlines: [
      { headline: 'Federal Reserve signals strong likelihood of rate cuts beginning in September', outlet: 'Wall Street Journal' },
      { headline: 'FOMC minutes show broad consensus for monetary easing', outlet: 'Financial Times' },
      { headline: 'Bond yields fall sharply on Fed dovish pivot', outlet: 'Bloomberg' },
    ],
  },
  {
    name: 'BTC ETF Institutional Inflow',
    headlines: [
      { headline: 'BlackRock Bitcoin ETF crosses $50 billion AUM milestone', outlet: 'CoinDesk' },
      { headline: 'Institutional crypto allocation reaches record levels, survey shows', outlet: 'Bloomberg' },
      { headline: 'Bitcoin surges past $65K on massive ETF inflow data', outlet: 'Reuters' },
    ],
  },
  {
    name: 'Gold Safe Haven Rally',
    headlines: [
      { headline: 'Gold prices surge past $2,500 on escalating Middle East tensions', outlet: 'Reuters' },
      { headline: 'Safe haven demand pushes precious metals to all-time highs', outlet: 'CNBC' },
      { headline: 'Central bank gold purchases accelerate in Q3 2026', outlet: 'Financial Times' },
    ],
  },
];

export function createSimulateRouter(
  clusteringEngine: ClusteringEngine,
  _confluenceEvaluator: ConfluenceEvaluator
): Router {
  const router = Router();

  // POST /api/simulate — Trigger a simulated breaking event
  router.post('/', async (req: Request, res: Response) => {
    try {
      const { scenarioIndex } = req.body;
      const idx = scenarioIndex ?? Math.floor(Math.random() * SIMULATED_SCENARIOS.length);
      const scenario = SIMULATED_SCENARIOS[idx % SIMULATED_SCENARIOS.length];

      // Ingest all scenario headlines into the clustering engine
      const clusters = [];
      for (const hl of scenario.headlines) {
        const cluster = await clusteringEngine.ingest({
          headline: hl.headline,
          outlet: hl.outlet,
          publishedAt: 'Just now',
        });
        clusters.push(cluster);
      }

      res.json({
        data: {
          scenario: scenario.name,
          clustersCreated: clusters.length,
          masterCluster: clusters[0],
        },
        message: `Simulated "${scenario.name}" event with ${scenario.headlines.length} headlines.`,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/simulate/scenarios — List available scenarios
  router.get('/scenarios', (_req: Request, res: Response) => {
    res.json({
      data: SIMULATED_SCENARIOS.map((s, i) => ({ index: i, name: s.name, headlineCount: s.headlines.length })),
    });
  });

  return router;
}
