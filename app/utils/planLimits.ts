export function formatGuestLimit(guests: number): string {
  return `Até ${guests.toLocaleString('pt-BR')} ${guests === 1 ? 'convidado' : 'convidados'}`
}

export function formatHourLimit(hours: number): string {
  return `Até ${hours} ${hours === 1 ? 'hora seguida' : 'horas seguidas'}`
}
