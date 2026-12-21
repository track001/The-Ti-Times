import React from 'react';
import {plainTerms} from './plainLanguage.js';
export default function PlainTerms({text}){const terms=plainTerms(text);return terms.length?<details className="article-terms"><summary>Plain-language terms</summary><dl>{terms.map(({term,meaning})=><React.Fragment key={term}><dt>{term}</dt><dd>{meaning}</dd></React.Fragment>)}</dl></details>:null;}
