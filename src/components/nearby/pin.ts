/** Built with textContent, so a business name can never inject markup. */
export function createPin(number: number, name: string): HTMLElement {
  const pin = document.createElement("div");
  pin.className = "pin";
  const label = document.createElement("span");
  label.className = "pin-name";
  label.textContent = name;
  pin.append(String(number), label);
  return pin;
}
