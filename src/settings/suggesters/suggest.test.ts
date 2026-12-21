import { getSuggestContainer } from './suggest';

describe('getSuggestContainer (#162)', () => {
  it('uses the body of the input element document', () => {
    const input = document.createElement('input');
    document.body.appendChild(input);
    expect(getSuggestContainer(input)).toBe(document.body);
  });

  it('uses the popout window document when the input lives there', () => {
    const popoutDoc = document.implementation.createHTMLDocument('popout');
    const input = popoutDoc.createElement('input');
    popoutDoc.body.appendChild(input);

    const container = getSuggestContainer(input);
    expect(container).toBe(popoutDoc.body);
    expect(container).not.toBe(document.body);
  });
});
