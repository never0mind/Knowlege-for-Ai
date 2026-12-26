/**
 * Безопасный парсер и вычислитель арифметических выражений без eval/Function.
 * Соблюдает строгий CSP (default-src 'self', без 'unsafe-eval').
 */

export class SafeExprError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SafeExprError';
  }
}

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

type ExprNode =
  | { kind: 'number'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'unary'; op: '+' | '-'; arg: ExprNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: ExprNode; right: ExprNode }
  | { kind: 'call'; name: string; args: ExprNode[] };

const ALLOWED_FUNCTIONS: Record<string, { minArgs: number; maxArgs: number; fn: (args: number[]) => number }> = {
  min: {
    minArgs: 1,
    maxArgs: 8,
    fn: (args) => Math.min(...args),
  },
  max: {
    minArgs: 1,
    maxArgs: 8,
    fn: (args) => Math.max(...args),
  },
  round: {
    minArgs: 1,
    maxArgs: 2,
    fn: (args) => {
      const value = args[0] ?? 0;
      const decimals = args[1] ?? 0;
      const factor = 10 ** Math.trunc(decimals);
      return Math.round(value * factor) / factor;
    },
  },
  clamp: {
    minArgs: 3,
    maxArgs: 3,
    fn: (args) => {
      const val = args[0] ?? 0;
      const lo = args[1] ?? 0;
      const hi = args[2] ?? 0;
      return Math.min(Math.max(val, lo), hi);
    },
  },
  abs: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args) => Math.abs(args[0] ?? 0),
  },
  pow: {
    minArgs: 2,
    maxArgs: 2,
    fn: (args) => (args[0] ?? 0) ** (args[1] ?? 0),
  },
  exp: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args) => Math.exp(args[0] ?? 0),
  },
  log: {
    minArgs: 1,
    maxArgs: 1,
    fn: (args) => Math.log(args[0] ?? 0),
  },
};

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (ch === undefined) break;

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      const start = i;
      let dotCount = 0;
      while (i < input.length) {
        const c = input[i];
        if (c === undefined) break;
        if (c === '.') {
          dotCount += 1;
          if (dotCount > 1) {
            throw new SafeExprError(`Invalid number literal near index ${start}`);
          }
          i += 1;
        } else if (/[0-9]/.test(c)) {
          i += 1;
        } else {
          break;
        }
      }
      const raw = input.slice(start, i);
      const parsed = Number(raw);
      if (!Number.isFinite(parsed)) {
        throw new SafeExprError(`Invalid number "${raw}"`);
      }
      tokens.push({ type: 'number', value: parsed });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      while (i < input.length) {
        const c = input[i];
        if (c !== undefined && /[a-zA-Z0-9_]/.test(c)) {
          i += 1;
        } else {
          break;
        }
      }
      tokens.push({ type: 'ident', value: input.slice(start, i) });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i += 1;
      continue;
    }

    throw new SafeExprError(`Unexpected character "${ch}" at index ${i}`);
  }

  return tokens;
}

class Parser {
  private pos = 0;

  constructor(private readonly tokens: Token[]) {}

  parse(): ExprNode {
    if (this.tokens.length === 0) {
      throw new SafeExprError('Expression cannot be empty');
    }
    const expr = this.parseAddSub();
    if (this.pos < this.tokens.length) {
      throw new SafeExprError('Unexpected trailing tokens in expression');
    }
    return expr;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token | undefined {
    const tok = this.tokens[this.pos];
    this.pos += 1;
    return tok;
  }

  private parseAddSub(): ExprNode {
    let left = this.parseMulDiv();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        this.consume();
        const right = this.parseMulDiv();
        left = { kind: 'binary', op: tok.value, left, right };
      } else {
        break;
      }
    }
    return left;
  }

  private parseMulDiv(): ExprNode {
    let left = this.parsePower();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'op' && (tok.value === '*' || tok.value === '/')) {
        this.consume();
        const right = this.parsePower();
        left = { kind: 'binary', op: tok.value, left, right };
      } else {
        break;
      }
    }
    return left;
  }

  private parsePower(): ExprNode {
    const base = this.parseUnary();
    const tok = this.peek();
    if (tok?.type === 'op' && tok.value === '^') {
      this.consume();
      const exponent = this.parsePower();
      return { kind: 'binary', op: '^', left: base, right: exponent };
    }
    return base;
  }

  private parseUnary(): ExprNode {
    const tok = this.peek();
    if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      this.consume();
      return { kind: 'unary', op: tok.value, arg: this.parseUnary() };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): ExprNode {
    const tok = this.consume();
    if (!tok) {
      throw new SafeExprError('Unexpected end of expression');
    }

    if (tok.type === 'number') {
      return { kind: 'number', value: tok.value };
    }

    if (tok.type === 'ident') {
      if (this.peek()?.type === 'lparen') {
        this.consume();
        const args: ExprNode[] = [];
        if (this.peek()?.type !== 'rparen') {
          while (true) {
            args.push(this.parseAddSub());
            if (this.peek()?.type === 'comma') {
              this.consume();
            } else {
              break;
            }
          }
        }
        const close = this.consume();
        if (close?.type !== 'rparen') {
          throw new SafeExprError(`Expected ")" after arguments to ${tok.value}`);
        }
        return { kind: 'call', name: tok.value, args };
      }
      return { kind: 'var', name: tok.value };
    }

    if (tok.type === 'lparen') {
      const inner = this.parseAddSub();
      const close = this.consume();
      if (close?.type !== 'rparen') {
        throw new SafeExprError('Expected closing ")"');
      }
      return inner;
    }

    throw new SafeExprError(`Unexpected token in expression`);
  }
}

function evalNode(node: ExprNode, variables: Record<string, number>): number {
  switch (node.kind) {
    case 'number':
      return node.value;
    case 'var': {
      const val = variables[node.name];
      if (val === undefined || !Number.isFinite(val)) {
        throw new SafeExprError(`Unknown or non-finite variable "${node.name}"`);
      }
      return val;
    }
    case 'unary': {
      const v = evalNode(node.arg, variables);
      return node.op === '-' ? -v : v;
    }
    case 'binary': {
      const left = evalNode(node.left, variables);
      const right = evalNode(node.right, variables);
      let res: number;
      switch (node.op) {
        case '+':
          res = left + right;
          break;
        case '-':
          res = left - right;
          break;
        case '*':
          res = left * right;
          break;
        case '/':
          if (right === 0) {
            throw new SafeExprError('Division by zero');
          }
          res = left / right;
          break;
        case '^':
          res = left ** right;
          break;
      }
      if (!Number.isFinite(res)) {
        throw new SafeExprError('Expression produced non-finite result');
      }
      return res;
    }
    case 'call': {
      const spec = ALLOWED_FUNCTIONS[node.name];
      if (!spec) {
        throw new SafeExprError(`Function "${node.name}" is not allowed`);
      }
      if (node.args.length < spec.minArgs || node.args.length > spec.maxArgs) {
        throw new SafeExprError(
          `Function "${node.name}" expects ${spec.minArgs}..${spec.maxArgs} args, got ${node.args.length}`,
        );
      }
      const evaluatedArgs = node.args.map((arg) => evalNode(arg, variables));
      const res = spec.fn(evaluatedArgs);
      if (!Number.isFinite(res)) {
        throw new SafeExprError(`Function "${node.name}" returned non-finite value`);
      }
      return res;
    }
  }
}

export function evaluateSafeExpression(
  expression: string,
  variables: Record<string, number>,
): number {
  const tokens = tokenize(expression);
  const ast = new Parser(tokens).parse();
  return evalNode(ast, variables);
}
