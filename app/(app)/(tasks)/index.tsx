import React from 'react';
import { SectionErrorBoundary } from '~/components/ui';
import TasksWorkspaceScreen from '~/features/tasks/TasksWorkspaceScreen';

export default function TasksRoute() {
  return (
    <SectionErrorBoundary label="tasks workspace">
      <TasksWorkspaceScreen />
    </SectionErrorBoundary>
  );
}
