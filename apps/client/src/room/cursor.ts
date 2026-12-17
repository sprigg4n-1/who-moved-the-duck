/** Курсор-рука над тим, що можна натиснути. Сцена успадковує його від сторінки. */
export function showPointer() {
  document.body.style.cursor = 'pointer'
}

export function resetCursor() {
  document.body.style.cursor = ''
}
