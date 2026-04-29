import { alert, toast } from 'burnt';

export function showSuccess(title: string) {
  toast({
    title,
    preset: 'done',
    haptic: 'success',
    duration: 2,
  });
}

export function showError(title: string) {
  toast({
    title,
    preset: 'error',
    haptic: 'error',
    duration: 3,
  });
}

export function showInfo(title: string) {
  alert({
    title,
    preset: 'spinner',
    duration: 2,
  });
}
