import { ClusteringEngine } from '../services/clusteringEngine.js';

export async function runClusteringTests() {
  console.log('\n🏃 Running NLP Clustering Engine Tests...');

  // Test Case 1: Deduplication of similar news headlines
  {
    const engine = new ClusteringEngine();

    // Ingest first headline
    const cluster1 = await engine.ingest({
      headline: 'Tesla FSD gets regulatory approval in Europe',
      outlet: 'Reuters',
      publishedAt: 'Just now'
    });

    // Ingest highly similar headline (different words, same core topic)
    const cluster2 = await engine.ingest({
      headline: 'Tesla FSD gets regulatory approval in Europe now',
      outlet: 'Bloomberg',
      publishedAt: 'Just now'
    });

    if (cluster1.id === cluster2.id) {
      console.log('✅ Test 1 Passed: Correctly grouped similar headlines into a single cluster.');
    } else {
      throw new Error('❌ Test 1 Failed: Created separate clusters for identical news events.');
    }

    if (cluster2.articleCount === 2) {
      console.log('✅ Test 2 Passed: Updated cluster article count to 2.');
    } else {
      throw new Error(`❌ Test 2 Failed: Expected article count to be 2, got ${cluster2.articleCount}`);
    }
  }

  // Test Case 2: Keeping different news events separate
  {
    const engine = new ClusteringEngine();

    const cluster1 = await engine.ingest({
      headline: 'Tesla gets European regulators green light to expand FSD beta tests',
      outlet: 'Reuters',
      publishedAt: 'Just now'
    });

    const cluster2 = await engine.ingest({
      headline: 'Federal Reserve signals rate cut likelihood in upcoming minutes',
      outlet: 'Bloomberg',
      publishedAt: 'Just now'
    });

    if (cluster1.id !== cluster2.id) {
      console.log('✅ Test 3 Passed: Correctly separated unrelated market events.');
    } else {
      throw new Error('❌ Test 3 Failed: Unrelated headlines were clustered together.');
    }
  }
}
