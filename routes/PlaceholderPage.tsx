import { EmptyState } from '../ui/EmptyState';
import type { ModuleDef } from './modules';

export default function PlaceholderPage({ module }: { module: ModuleDef }) {
  return (
    <>
      <h1>{module.label}</h1>
      <EmptyState
        title="Bu modül henüz geliştirilmedi"
        description={`${module.description} Planlanan aşama: ${module.phase}.`}
      />
    </>
  );
}
