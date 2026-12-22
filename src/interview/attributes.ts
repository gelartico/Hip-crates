import type {Topic} from './catalog';

export type Attribute='onset'|'course'|'intensity'|'worse'|'relief';
type Binding=Partial<Record<Attribute,Topic>>;
type Subjects=Partial<Record<Topic,Binding|'denied'>>;

// References only. The actual statements remain in the approved interview.
// A missing binding means that the attribute is unknown for this subject.
// A documented negative answers the premise before any attribute is sought.
const weight:Binding={onset:'weightTime',course:'weight'};
const medication:Binding={onset:'medicationTime'};
const pain:Binding={onset:'onset',intensity:'intensity',worse:'worse'};
const pleuralPain:Binding={course:'pain',worse:'worse'};
const recurrent:Binding={onset:'procedure',course:'procedure'};
const episode:Binding={onset:'onset',course:'course'};
const intermittent:Binding={onset:'onset',worse:'worse',relief:'relief'};
const focal:Binding={onset:'lastWell',course:'course'};

const attributes:Record<string,Subjects>={
  caso_resp_001:{
    pain,chest:pain,fever:{...episode,intensity:'fever'},chills:{onset:'onset',intensity:'chills'},
    cold:{onset:'cold',course:'cold'},breath:{worse:'breath'},medication,
    fatigue:{intensity:'fatigue'},allergy:'denied',surgery:'denied',pressure:'denied',tobacco:'denied',
  },
  'PLE-01':{breath:{...episode,worse:'worse'},weight,fever:'denied',pain:'denied',chest:'denied'},
  'PLE-02':{fever:{course:'fever'},breath:{course:'breath'},pain:pleuralPain,chest:pleuralPain,trauma:'denied'},
  'PLE-03':{weight,breath:recurrent,procedure:recurrent,position:'denied',fever:'denied'},
  'EPI-01':{breath:{...episode,worse:'breath'},cough:episode,medication:'denied',autoimmune:'denied'},
  'EPI-02':{breath:{...intermittent,course:'breath'},cough:{...intermittent,course:'cough'},
    exposure:{worse:'worse',relief:'relief'}},
  'EPI-03':{breath:episode,cough:{onset:'onset'},medication,edema:'denied',position:'denied'},
  'SIN-01':{consciousness:{...episode,relief:'recovery'},event:{onset:'event'},recovery:{course:'recovery'},
    warning:{relief:'recovery'},palpitations:'denied',chest:'denied'},
  'SIN-02':{medication,vertigo:{onset:'vertigo',worse:'vertigo'}},
  'SIN-03':{consciousness:episode,event:{onset:'event'},warning:'denied'},
  'PAN-01':{pain:{course:'course'}},
  'PAN-02':{fever:{intensity:'fever'}},
  'PAN-03':{pain:episode,admission:{onset:'admission'}},
  'ACV-01':{speech:focal,weakness:focal,lastWell:{onset:'lastWell'}},
  'ACV-02':{vertigo:episode},
  'ACV-03':{consciousness:{course:'consciousness'}},
};

export function attributeOf(id:string,subject:Topic,attribute:Attribute):Topic|undefined {
  const rule=attributes[id]?.[subject];
  return rule==='denied'?subject:rule?.[attribute];
}
