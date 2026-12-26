import type { ContentUnit } from '@/schemas/content';

const demoModules = import.meta.glob<ContentUnit>('../../content/demo/**/*.json', {
  eager: true,
  import: 'default',
});

const prodModules = import.meta.glob<ContentUnit>('../../content/modules/**/*.json', {
  eager: true,
  import: 'default',
});

function sortUnits(units: ContentUnit[]): ContentUnit[] {
  return [...units].sort((a, b) => {
    if (a.module_id !== b.module_id) {
      return a.module_id.localeCompare(b.module_id);
    }
    if (a.block_id !== b.block_id) {
      return a.block_id.localeCompare(b.block_id);
    }
    return a.order - b.order;
  });
}

export function loadDemoUnits(): ContentUnit[] {
  return sortUnits(Object.values(demoModules));
}

export function loadModuleUnits(): ContentUnit[] {
  return sortUnits(Object.values(prodModules));
}

export function getActiveUnits(forceDemo = false): {
  units: ContentUnit[];
  source: 'modules' | 'demo';
} {
  const modules = loadModuleUnits();
  if (!forceDemo && modules.length > 0) {
    return { units: modules, source: 'modules' };
  }
  return { units: loadDemoUnits(), source: 'demo' };
}
