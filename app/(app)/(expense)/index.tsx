import React from 'react';
import { SectionErrorBoundary } from '~/components/ui';
import ExpenseWorkspaceScreen from '~/features/expenses/ExpenseWorkspaceScreen';

export default function ExpenseRoute() {
  return (
    <SectionErrorBoundary label="expense workspace">
      <ExpenseWorkspaceScreen />
    </SectionErrorBoundary>
  );
}
