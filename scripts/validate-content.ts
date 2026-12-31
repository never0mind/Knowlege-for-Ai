import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { ContentUnitSchema, type ContentUnit } from '../src/schemas/content';
import { lintModuleContent } from '../src/schemas/contentLint';
import { evaluateP1Model } from '../src/engine/p1-models';
import { expressionToLatex } from '../src/utils/formulaToLatex';

const ROOT_DIR = process.cwd();
const DEMO_DIR = path.join(ROOT_DIR, 'content', 'demo');
const MODULES_DIR = path.join(ROOT_DIR, 'content', 'modules');

function collectJsonFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsonFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

function inferModulePrefix(unitId: string): string | null {
  const match = /^([a-z0-9]+)-/.exec(unitId);
  return match?.[1] ?? null;
}

function validateGroup(
  files: string[],
  groupName: string,
): { units: ContentUnit[]; errors: string[]; warnings: string[] } {
  const units: ContentUnit[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  const seenIds = new Map<string, string>();

  for (const filePath of files) {
    const relPath = path.relative(ROOT_DIR, filePath);
    let rawJson: unknown;
    try {
      rawJson = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch (err) {
      errors.push(`[${groupName}] ${relPath}: invalid JSON (${String(err)})`);
      continue;
    }

    const parsed = ContentUnitSchema.safeParse(rawJson);
    if (!parsed.success) {
      const issues = parsed.error.issues
        .map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`)
        .join('; ');
      errors.push(`[${groupName}] ${relPath}: schema validation failed -> ${issues}`);
      continue;
    }

    const unit = parsed.data;
    const prevFile = seenIds.get(unit.id);
    if (prevFile) {
      errors.push(
        `[${groupName}] ${relPath}: duplicate unit id "${unit.id}" (already defined in ${prevFile})`,
      );
      continue;
    }
    seenIds.set(unit.id, relPath);

    if (unit.kind === 'topic') {
      for (const section of unit.steps.theory_sections) {
        if (section.anchor?.kind === 'formula') {
          try {
            const latex = expressionToLatex(
              section.anchor.expression,
              section.anchor.latex,
            );
            katex.renderToString(latex, {
              displayMode: true,
              throwOnError: true,
              strict: false,
              trust: false,
            });
          } catch (err) {
            errors.push(
              `[${groupName}] ${relPath}: formula in section "${section.id}" failed KaTeX render (${String(err)})`,
            );
          }
        }
      }
      if (groupName === 'modules') {
        const firstSection = unit.steps.theory_sections[0];
        if (!firstSection?.pre_challenge_feedback) {
          errors.push(
            `[${groupName}] ${relPath}: CR-08 requires pre_challenge_feedback in theory_sections[0] for production units`,
          );
        }
      }
      for (const widget of unit.steps.active_practice.practices) {
        if (widget.type === 'P1') {
          try {
            const evalRes = evaluateP1Model(widget, {});
            if (!evalRes.kpis.some((k) => k.key === widget.goal.metric_key)) {
              errors.push(
                `[${groupName}] ${relPath}: P1 widget "${widget.id}" goal.metric_key "${widget.goal.metric_key}" not found in model "${widget.model_id}" outputs`,
              );
            }
          } catch (err) {
            errors.push(
              `[${groupName}] ${relPath}: P1 widget "${widget.id}" failed evaluation (${String(err)})`,
            );
          }
        }
      }
    }

    if (groupName === 'modules') {
      const lintIssues = lintModuleContent(rawJson);
      for (const issue of lintIssues) {
        errors.push(`[${groupName}] ${relPath}: ${issue}`);
      }
    }

    units.push(unit);
  }

  // Cross-file validation (CR-06 / D9)
  const populatedModules = new Set(units.map((u) => u.module_id));

  for (const unit of units) {
    const checkStrictRef = (refId: string, fieldName: string) => {
      if (seenIds.has(refId)) return;
      const targetModule = inferModulePrefix(refId);
      if (targetModule && !populatedModules.has(targetModule)) {
        warnings.push(
          `[${groupName}] ${unit.id}.${fieldName}: "${refId}" points to unpopulated module "${targetModule}" (skipped)`,
        );
      } else {
        errors.push(
          `[${groupName}] ${unit.id}.${fieldName}: missing referenced unit "${refId}"`,
        );
      }
    };

    for (const depId of unit.depends_on) {
      checkStrictRef(depId, 'depends_on');
    }

    if (unit.kind === 'block_exam') {
      for (const topicId of unit.exam_payload.mixed_topics) {
        checkStrictRef(topicId, 'exam_payload.mixed_topics');
      }
    }

    for (const relId of unit.related_units) {
      if (!seenIds.has(relId)) {
        warnings.push(
          `[${groupName}] ${unit.id}.related_units: "${relId}" is not created yet`,
        );
      }
    }
  }

  return { units, errors, warnings };
}

function main() {
  const demoFiles = collectJsonFiles(DEMO_DIR);
  const moduleFiles = collectJsonFiles(MODULES_DIR);

  const demoRes = validateGroup(demoFiles, 'demo');
  const modRes = validateGroup(moduleFiles, 'modules');

  const allWarnings = [...demoRes.warnings, ...modRes.warnings];
  const allErrors = [...demoRes.errors, ...modRes.errors];

  for (const warn of allWarnings) {
    console.warn(`[WARN] ${warn}`);
  }
  for (const err of allErrors) {
    console.error(`[ERROR] ${err}`);
  }

  console.log(
    `Content validation: ${demoRes.units.length} demo unit(s), ${modRes.units.length} module unit(s), ${allWarnings.length} warning(s), ${allErrors.length} error(s).`,
  );

  if (allErrors.length > 0) {
    process.exit(1);
  }
}

main();
