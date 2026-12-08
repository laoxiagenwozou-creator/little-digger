const PUPS = {
  redpanda:   {name: '团团', dark: '#923e38', coat: '#d98263', fur: '#dd895c'},
  kingfisher: {name: '小羽', dark: '#285d71', coat: '#6fbac4', fur: '#528fa9'},
  squirrel:   {name: '榛榛', dark: '#78472f', coat: '#e4aa65', fur: '#cc8056'},
  hedgehog:   {name: '针针', dark: '#5f5940', coat: '#9abb76', fur: '#c59b72'},
  penguin:    {name: '冰豆', dark: '#4d6287', coat: '#92aee2', fur: '#737c93'}
};

// Separate limbs let each animal take a few steps and wave when it arrives.
function pupFigure(who) {
  const friend = PUPS[who];
  const {coat, dark, fur} = friend;
  return `<svg class="pup-svg friend-svg" viewBox="0 0 146 166" aria-hidden="true">
    <g stroke="${dark}" stroke-width="2.5" stroke-linejoin="round">
      <g transform="translate(58 132)"><g class="pup-leg stride-a"><ellipse rx="13" ry="19" cy="9" fill="${fur}"/></g></g>
      <g transform="translate(90 132)"><g class="pup-leg stride-b"><ellipse rx="13" ry="19" cy="9" fill="${fur}"/></g></g>
      <path d="M37 104q-17 2-20 18 1 7 8 5 6-10 16-11z" fill="${fur}"/>
      <path class="friend-wave" d="M103 105q14 0 19-14 6-6 9 2-2 18-24 28z" fill="${fur}"/>
      <path d="M43 101q31-20 62 0l5 26q-2 18-37 18-36 0-38-16z" fill="${coat}"/>
      <path d="M72 109q-13 5-12 17 11 1 17-8 6-7 5-12z" fill="#fbebc1"/>
    </g>
    <image href="${ART['friend-' + who]}" x="16" y="3" width="113" height="104" preserveAspectRatio="xMidYMax meet"/>
  </svg>`;
}
