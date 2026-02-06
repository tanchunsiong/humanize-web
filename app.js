/**
 * Humanize Web - Client-side AI writing detection and rewriting
 * Port of humanize-ai-detector and humanize-rewriter to browser JS
 * Built during night shift, 2026-02-07
 */

// =============================================================================
// DETECTION PATTERNS
// =============================================================================

const DETECTION_PATTERNS = {
  inflated_significance: {
    name: 'Inflated Significance',
    description: 'Puffs up importance with vague significance claims',
    weight: 3,
    patterns: [
      /\bstands?\s+as\b/gi,
      /\bserves?\s+as\b/gi,
      /\b(is|are)\s+a\s+testament\b/gi,
      /\bunderscores?\s+(its|the|their)\s+importance\b/gi,
      /\bhighlights?\s+(its|the|their)\s+significance\b/gi,
      /\breflects?\s+broader\b/gi,
      /\bsymboliz(es?|ing)\s+(its|the|their)\s+(ongoing|enduring|lasting)\b/gi,
      /\bsetting\s+the\s+stage\s+for\b/gi,
      /\bmarking\s+a\s+(pivotal|key|crucial)\s+moment\b/gi,
      /\brepresents?\s+a\s+shift\b/gi,
      /\beverchanging\s+landscape\b/gi,
      /\bindellible\s+mark\b/gi,
    ],
  },

  filler_phrases: {
    name: 'Filler Phrases',
    description: 'Unnecessary padding that adds no meaning',
    weight: 3,
    patterns: [
      /\bIt'?s?\s+worth\s+noting\s+that\b/gi,
      /\bIt'?s?\s+important\s+to\s+note\s+that\b/gi,
      /\bIt'?s?\s+interesting\s+to\s+note\s+that\b/gi,
      /\bAt\s+the\s+end\s+of\s+the\s+day\b/gi,
      /\bWhen\s+all\s+is\s+said\s+and\s+done\b/gi,
      /\bAll\s+things\s+considered\b/gi,
      /\bIn\s+today'?s?\s+(world|age|era|landscape|climate)\b/gi,
      /\bIn\s+the\s+modern\s+(world|age|era)\b/gi,
      /\bIn\s+our\s+current\s+(world|age|era|climate)\b/gi,
      /\bThe\s+fact\s+of\s+the\s+matter\s+is\b/gi,
      /\bNeedless\s+to\s+say\b/gi,
    ],
  },

  ai_vocabulary: {
    name: 'AI Vocabulary',
    description: 'Words overused by AI models',
    weight: 2,
    patterns: [
      /\bdelve\b/gi,
      /\btapestry\b/gi,
      /\bpivotal\b/gi,
      /\blandscape\b(?!\s+(painting|architect|design))/gi,
      /\bjourney\b(?!\s+(by|to\s+[A-Z]))/gi,
      /\bfoster(s|ed|ing)?\b(?!\s+(child|parent|home|care))/gi,
      /\bmultifaceted\b/gi,
      /\bholistic\b/gi,
      /\bsynerg(y|ies|istic)\b/gi,
      /\blever(age|aging)\b/gi,
      /\bintricat(e|es|ies)\b/gi,
      /\binterplay\b/gi,
      /\bgarner(s)?\b/gi,
      /\bshowcas(e|es|ing)\b/gi,
      /\bunderscore(s|d)?\b/gi,
      /\bnuance(s|d)?\b/gi,
      /\bnavigate\s+(the\s+)?(complexities|intricacies|challenges)\b/gi,
      /\bembark(s|ed|ing)?\s+(on|upon)\b/gi,
      /\bunravel(s|ed|ing)?\b/gi,
    ],
  },

  promotional: {
    name: 'Promotional Language',
    description: 'Advertisement-like, non-neutral tone',
    weight: 3,
    patterns: [
      /\bgroundbreaking\b/gi,
      /\brevolutionary\b/gi,
      /\btransformative\b/gi,
      /\bcutting-?edge\b/gi,
      /\bstate-of-the-art\b/gi,
      /\bgame-?changing\b/gi,
      /\bworld-?class\b/gi,
      /\bindustry-?leading\b/gi,
      /\bbest-in-class\b/gi,
      /\brenowned\b/gi,
      /\bbreathtaking\b/gi,
      /\bstunning\b/gi,
      /\bboasts?\s+a\b/gi,
      /\bcommitment\s+to\b/gi,
    ],
  },

  conjunctive_stacking: {
    name: 'Conjunctive Stacking',
    description: 'Overuse of transition words',
    weight: 2,
    patterns: [
      /\bMoreover\b/g,
      /\bFurthermore\b/g,
      /\bAdditionally\b/g,
      /\bConsequently\b/g,
      /\bNevertheless\b/g,
      /\bNonetheless\b/g,
      /\bIn\s+addition\b/gi,
    ],
  },

  negative_parallelism: {
    name: 'Negative Parallelism',
    description: '"Not just X, but also Y" constructions',
    weight: 2,
    patterns: [
      /\bnot\s+(just|only|merely)\s+[\w\s]+,?\s+but\s+(also|additionally)\b/gi,
      /\bmore\s+than\s+(just|merely)\s+a\b/gi,
    ],
  },

  em_dash_overuse: {
    name: 'Em Dash Overuse',
    description: 'Excessive use of — for parentheticals',
    weight: 1,
    patterns: [
      /—[^—]+—/g,
    ],
  },

  superficial_ing: {
    name: 'Superficial -ing Phrases',
    description: 'Tacks -ing phrases for fake depth',
    weight: 2,
    patterns: [
      /,\s*(highlighting|underscoring|emphasizing|reflecting|symbolizing|showcasing|fostering)\s+/gi,
    ],
  },

  rule_of_three: {
    name: 'Rule of Three',
    description: 'Overuse of three-item lists',
    weight: 1,
    patterns: [
      /\b(innovative|dynamic|vibrant|impactful|transformative|revolutionary),\s*(innovative|dynamic|vibrant|impactful|transformative|revolutionary),\s*and\s*(innovative|dynamic|vibrant|impactful|transformative|revolutionary)\b/gi,
    ],
  },
};

// =============================================================================
// REWRITING PATTERNS
// =============================================================================

const REWRITE_PATTERNS = {
  inflatedSymbolism: {
    patterns: [
      /(?:is|serves as|acts as|becomes|stands as) (?:a|the) (?:powerful |compelling |vivid )?(?:testament|beacon|symbol|emblem|reminder|mirror|window|lens|reflection) (?:to|of|into)/gi,
      /illuminat(?:es|ing) (?:the )?(?:broader |deeper |underlying )?(?:complexities|tensions|dynamics|realities)/gi,
    ],
    replace: () => 'shows'
  },

  promotional: {
    patterns: [
      /\b(?:game-?changing|groundbreaking|revolutionary|transformative|innovative|cutting-?edge|state-of-the-art|world-?class|industry-?leading|best-in-class)\b/gi,
    ],
    replace: (match) => {
      const simplify = {
        'game-changing': 'significant', 'gamechanging': 'significant',
        'groundbreaking': 'new', 'revolutionary': 'major',
        'transformative': 'substantial', 'innovative': 'new',
        'cutting-edge': 'modern', 'cuttingedge': 'modern',
        'state-of-the-art': 'modern', 'world-class': 'excellent',
        'worldclass': 'excellent', 'industry-leading': 'leading',
        'industryleading': 'leading', 'best-in-class': 'top'
      };
      return simplify[match.toLowerCase()] || match;
    }
  },

  fillerPhrases: {
    patterns: [
      /\b(?:It'?s? (?:worth noting|important to note|interesting to note) that )/gi,
      /\b(?:One thing (?:to keep in mind|worth mentioning) is that )/gi,
      /\b(?:At the end of the day|When all is said and done|All things considered)[,]? /gi,
      /\b(?:In (?:today's|the modern|our current) (?:world|age|era|landscape|climate))[,]? /gi,
      /\b(?:The fact of the matter is (?:that )?)/gi,
      /\b(?:Needless to say)[,]? /gi,
    ],
    replace: () => ''
  },

  aiVocabulary: {
    patterns: [
      /\bdelve(?:s|d)?(?: into| deeper)?\b/gi,
      /\btapestry\b/gi,
      /\bnuance[ds]?\b/gi,
      /\bpivotal\b/gi,
      /\bunravel(?:s|ed|ing)?\b/gi,
      /\bnavigate(?:s|d)? (?:the )?(?:complexities|intricacies|challenges)\b/gi,
      /\blandscape\b(?! painting| architect| design)/gi,
      /\bjourney\b(?! by| to [A-Z])/gi,
      /\bembark(?:s|ed|ing)? (?:on|upon)\b/gi,
      /\bfoster(?:s|ed|ing)?\b(?! child| parent| home| care)/gi,
      /\beverchanging\b/gi,
      /\bever-changing\b/gi,
      /\bmultifaceted\b/gi,
      /\bholistic\b/gi,
      /\bsynerg(?:y|ies|istic)\b/gi,
      /\blever(?:age|aging)\b/gi,
    ],
    replace: (match) => {
      const simplify = {
        'delve': 'explore', 'delves': 'explores', 'delved': 'explored',
        'delve into': 'examine', 'delve deeper': 'look closer',
        'tapestry': 'mix', 'nuance': 'detail', 'nuances': 'details',
        'nuanced': 'detailed', 'pivotal': 'key',
        'unravel': 'understand', 'unravels': 'explains',
        'unraveled': 'explained', 'unraveling': 'explaining',
        'navigate the complexities': 'handle the challenges',
        'navigate the intricacies': 'work through the details',
        'navigates the complexities': 'handles the challenges',
        'landscape': 'field', 'journey': 'process',
        'embark on': 'start', 'embarks on': 'starts',
        'embarked on': 'started', 'embarking on': 'starting',
        'embark upon': 'begin', 'foster': 'encourage',
        'fosters': 'encourages', 'fostered': 'encouraged',
        'fostering': 'encouraging', 'everchanging': 'changing',
        'ever-changing': 'changing', 'multifaceted': 'complex',
        'holistic': 'complete', 'synergy': 'teamwork',
        'synergies': 'benefits', 'synergistic': 'combined',
        'leverage': 'use', 'leveraging': 'using'
      };
      return simplify[match.toLowerCase()] || match;
    }
  },

  emDashOveruse: {
    patterns: [/—([^—]+)—/g],
    replace: (match, content) => content ? `, ${content.trim()},` : match
  },

  conjunctiveStacking: {
    patterns: [
      /\b(Moreover|Furthermore|Additionally|Consequently|Nevertheless|Nonetheless),/gi,
    ],
    replace: (match) => {
      const simplify = {
        'moreover,': 'Also,', 'furthermore,': 'Also,',
        'additionally,': 'Also,', 'consequently,': 'So,',
        'nevertheless,': 'Still,', 'nonetheless,': 'Still,'
      };
      return simplify[match.toLowerCase()] || match;
    }
  },

  negativeParallelism: {
    patterns: [
      /not (?:just|only|merely) ([^,]+),? but (?:also|additionally) ([^.]+)/gi,
    ],
    replace: (match, x, y) => `${x.trim()} and ${y.trim()}`
  },
};

// =============================================================================
// ANALYSIS FUNCTIONS
// =============================================================================

function analyzeText(text) {
  const results = {
    score: 0,
    categories: [],
    totalMatches: 0,
  };

  for (const [key, category] of Object.entries(DETECTION_PATTERNS)) {
    const matches = [];
    
    for (const pattern of category.patterns) {
      const found = text.match(pattern);
      if (found) {
        matches.push(...found);
      }
    }

    if (matches.length > 0) {
      results.categories.push({
        name: category.name,
        description: category.description,
        weight: category.weight,
        count: matches.length,
        examples: [...new Set(matches)].slice(0, 5),
      });
      results.totalMatches += matches.length;
      results.score += matches.length * category.weight;
    }
  }

  // Normalize score to 0-100
  const wordCount = text.split(/\s+/).length;
  const rawScore = results.score;
  
  // Score based on density: patterns per 100 words
  const density = (rawScore / wordCount) * 100;
  results.score = Math.min(100, Math.round(density * 5));

  return results;
}

function getScoreLabel(score) {
  if (score <= 15) return { label: 'Very Human', description: 'Minimal AI patterns detected', class: 'low' };
  if (score <= 35) return { label: 'Mostly Human', description: 'Some AI patterns, generally natural', class: 'low' };
  if (score <= 55) return { label: 'Mixed', description: 'Notable AI patterns present', class: 'medium' };
  if (score <= 75) return { label: 'AI-ish', description: 'Many AI patterns detected', class: 'high' };
  return { label: 'Very AI', description: 'Heavy AI writing patterns', class: 'high' };
}

// =============================================================================
// REWRITING FUNCTIONS
// =============================================================================

function rewriteText(text) {
  let result = text;
  const changes = [];

  for (const [key, category] of Object.entries(REWRITE_PATTERNS)) {
    for (const pattern of category.patterns) {
      result = result.replace(pattern, (match, ...args) => {
        const replacement = category.replace(match, ...args);
        if (replacement !== match) {
          changes.push({ from: match, to: replacement });
        }
        return replacement;
      });
    }
  }

  // Clean up double spaces and punctuation
  result = result.replace(/\s{2,}/g, ' ');
  result = result.replace(/,\s*,/g, ',');
  result = result.replace(/\.\s*,/g, '.');
  result = result.replace(/,\s*\./g, '.');

  const originalLength = text.length;
  const newLength = result.length;
  const reduction = originalLength > 0 
    ? Math.round((1 - newLength / originalLength) * 100) 
    : 0;

  return {
    text: result.trim(),
    changes: changes,
    reduction: reduction,
  };
}

// =============================================================================
// UI FUNCTIONS
// =============================================================================

document.addEventListener('DOMContentLoaded', () => {
  // Tab switching
  const tabs = document.querySelectorAll('.tab');
  const tabContents = document.querySelectorAll('.tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetId = tab.dataset.tab;
      
      tabs.forEach(t => t.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      
      tab.classList.add('active');
      document.getElementById(targetId).classList.add('active');
    });
  });

  // Analyze functionality
  const analyzeBtn = document.getElementById('analyze-btn');
  const analyzeInput = document.getElementById('analyze-input');
  const analyzeResults = document.getElementById('analyze-results');
  const analyzeClear = document.getElementById('analyze-clear');

  analyzeBtn.addEventListener('click', () => {
    const text = analyzeInput.value.trim();
    if (!text) return;

    const results = analyzeText(text);
    const scoreInfo = getScoreLabel(results.score);

    // Update score display
    document.getElementById('score-value').textContent = results.score;
    document.getElementById('score-label').textContent = scoreInfo.label;
    document.getElementById('score-description').textContent = scoreInfo.description;

    const scoreCircle = document.querySelector('.score-circle');
    scoreCircle.className = 'score-circle ' + scoreInfo.class;

    // Update patterns list
    const patternsList = document.getElementById('patterns-found');
    
    if (results.categories.length === 0) {
      patternsList.innerHTML = `
        <div class="no-patterns">
          <div class="icon">✨</div>
          <p>No AI patterns detected! Your text looks natural.</p>
        </div>
      `;
    } else {
      patternsList.innerHTML = results.categories.map(cat => `
        <div class="pattern-item">
          <div class="pattern-header">
            <span class="pattern-name">${cat.name}</span>
            <span class="pattern-count">${cat.count} found</span>
          </div>
          <div class="pattern-examples">
            ${cat.examples.map(ex => `<code>${escapeHtml(ex)}</code>`).join(' ')}
          </div>
        </div>
      `).join('');
    }

    analyzeResults.classList.remove('hidden');
  });

  analyzeClear.addEventListener('click', () => {
    analyzeInput.value = '';
    analyzeResults.classList.add('hidden');
  });

  // Rewrite functionality
  const rewriteBtn = document.getElementById('rewrite-btn');
  const rewriteInput = document.getElementById('rewrite-input');
  const rewriteResults = document.getElementById('rewrite-results');
  const rewriteClear = document.getElementById('rewrite-clear');
  const copyBtn = document.getElementById('copy-btn');

  rewriteBtn.addEventListener('click', () => {
    const text = rewriteInput.value.trim();
    if (!text) return;

    const results = rewriteText(text);

    // Update stats
    document.getElementById('changes-count').textContent = results.changes.length;
    document.getElementById('reduction').textContent = results.reduction + '%';

    // Update output
    document.getElementById('rewrite-output').textContent = results.text;

    // Update diff
    const diffOutput = document.getElementById('diff-output');
    if (results.changes.length === 0) {
      diffOutput.innerHTML = '<p>No changes made — your text already looks natural!</p>';
    } else {
      diffOutput.innerHTML = results.changes.map(change => 
        `<span class="diff-removed">${escapeHtml(change.from)}</span> → <span class="diff-added">${escapeHtml(change.to)}</span>`
      ).join('<br>');
    }

    rewriteResults.classList.remove('hidden');
  });

  rewriteClear.addEventListener('click', () => {
    rewriteInput.value = '';
    rewriteResults.classList.add('hidden');
  });

  copyBtn.addEventListener('click', () => {
    const text = document.getElementById('rewrite-output').textContent;
    navigator.clipboard.writeText(text).then(() => {
      copyBtn.textContent = '✓ Copied!';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.textContent = '📋 Copy';
        copyBtn.classList.remove('copied');
      }, 2000);
    });
  });
});

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
