import { Component } from 'solid-js';

interface GrammarRulesProps {
  onExampleClick?: (example: string) => void;
}

export const GrammarRules: Component<GrammarRulesProps> = (props) => {
  const handleExampleClick = (example: string) => {
    if (props.onExampleClick) {
      props.onExampleClick(example);
    }
  };

  const symbols = [
    { pattern: 'd / D', description: 'Diamond', detail: 'Angular geometric form' },
    { pattern: 'h / H', description: 'Horizontal hook', detail: 'Curved stroke left to right' },
    { pattern: 'l / L', description: 'L-stroke', detail: 'Horizontal with diagonal stem' },
    { pattern: 'v / V', description: 'Vertical hook', detail: 'Curved stroke top to right' },
    { pattern: 'x', description: 'Empty space', detail: 'Creates gap in pattern' },
    { pattern: '-', description: 'Solid ring', detail: 'Filled circular form' },
  ];

  const basicExamples = [
    { pattern: 'd', description: 'Single diamond' },
    { pattern: 'h2', description: 'Two horizontal hooks' },
    { pattern: 'l3', description: 'Three L-strokes' },
    { pattern: 'v', description: 'Single vertical hook' },
  ];

  const complexExamples = [
    { pattern: 'd2h2', description: 'Two diamonds, two hooks' },
    { pattern: 'lVh', description: 'L-stroke, rotated vertical hook, horizontal hook' },
    { pattern: 'd3x2h', description: 'Three diamonds, two spaces, one hook' },
    { pattern: 'dHl', description: 'Diamond, rotated horizontal hook, L-stroke' },
    { pattern: 'LxV', description: 'Rotated L-stroke, space, rotated vertical hook' },
    { pattern: 'h2xl2', description: 'Two hooks, space, two L-strokes' },
  ];

  const ExampleCard: Component<{ pattern: string; description: string }> = (exampleProps) => (
    <div 
      class="example-card"
      onClick={() => handleExampleClick(exampleProps.pattern)}
      title={`Click to use: ${exampleProps.pattern}`}
    >
      <div class="example-pattern">{exampleProps.pattern}</div>
      <div class="example-description">{exampleProps.description}</div>
    </div>
  );

  return (
    <div class="grammar-rules-simple">
      <div class="grammar-header">
        <h2>Grammar Rules</h2>
        <p>Create patterns using calligraphic symbols and simple rules.</p>
      </div>

      {/* Symbols */}
      <div class="grammar-section">
        <h3>Symbols</h3>
        <div class="symbols-grid">
          {symbols.map(symbol => (
            <div class="symbol-card">
              <div class="symbol-pattern">{symbol.pattern}</div>
              <div class="symbol-description">{symbol.description}</div>
              <div class="symbol-detail">{symbol.detail}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Rules */}
      <div class="grammar-section">
        <h3>Syntax Rules</h3>
        <div class="rules-list">
          <div class="rule-item">
            <strong>Numbers:</strong> Add after symbol to repeat (e.g., <code>d2</code> = two diamonds, <code>h3</code> = three hooks)
          </div>
          <div class="rule-item">
            <strong>Uppercase:</strong> Rotates symbol 180° (e.g., <code>D</code> = rotated diamond, <code>H</code> = rotated horizontal hook)
          </div>
          <div class="rule-item">
            <strong>Combine:</strong> Chain symbols together to create patterns (e.g., <code>d2h2</code> = two diamonds followed by two hooks)
          </div>
          <div class="rule-item">
            <strong>Spaces:</strong> Use <code>x</code> to create gaps for rhythm and breathing room (e.g., <code>d2x2h</code> = two diamonds, two spaces, one hook)
          </div>
        </div>
      </div>

      {/* Basic Examples */}
      <div class="grammar-section">
        <h3>Basic Patterns</h3>
        <div class="examples-grid">
          {basicExamples.map(example => (
            <ExampleCard pattern={example.pattern} description={example.description} />
          ))}
        </div>
      </div>

      {/* Complex Examples */}
      <div class="grammar-section">
        <h3>Complex Patterns</h3>
        <div class="examples-grid">
          {complexExamples.map(example => (
            <ExampleCard pattern={example.pattern} description={example.description} />
          ))}
        </div>
      </div>

      {/* Tips */}
      <div class="grammar-section">
        <h3>Tips</h3>
        <div class="rules-list">
          <div class="rule-item">
            Start simple with basic patterns like <code>d</code> or <code>h</code>
          </div>
          <div class="rule-item">
            Combine normal and rotated versions for variety
          </div>
          <div class="rule-item">
            Use <code>x</code> to control spacing and create rhythm
          </div>
          <div class="rule-item">
            Stack multiple rings with different grammars for complexity
          </div>
        </div>
      </div>
    </div>
  );
};
