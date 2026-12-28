"""Episode 3. Hindi and Hinglish phrases, in matching pairs."""
from pathlib import Path
import asyncio,json,edge_tts
folder=Path(__file__).resolve().parent/'copy_case'
folder.mkdir(exist_ok=True)
lines="""चिंटू के पापा|नकल करते हुए|पकड़े गए।/Chintu ke Papa|nakal karte hue|pakde gaye!
और शिकायत करने वाला|कोई और नहीं,|खुद चिंटू था।/Aur shikayat karne wala|koi aur nahi,|khud Chintu tha.
याद है वो|टिफिन वाला पराठा?|उसी के बदले/Yaad hai woh|tiffin wala paratha?|Usi ke badle
चिंटू ने अपने पापा को|गणित के दस सवाल|करने को दिए थे।/Chintu ne apne Papa ko|Maths ke 10 sawaal|karne ko diye the.
पापा ने तो|शाम को ही|कॉपी लौटा दी।/Papa ne toh|shaam ko hi|copy lauta di.
बोले, बेटा,|तेरे पापा स्कूल में|टॉपर थे।/Bole, beta,|tere Papa school mein|topper the!
अगले दिन|मैम ने चिंटू और गोलू को|खड़ा कर दिया।/Agle din|ma'am ne Chintu aur Golu ko|khada kar diya.
बोलीं, तुम दोनों ने|एक दूसरे की|नकल की है।/Bolin, tum dono ne|ek doosre ki|nakal ki hai!
चिंटू बोला,|मैम, जवाब तो|एक जैसे ही आएँगे ना?/Chintu bola,|Ma'am, jawaab toh|ek jaise hi aayenge na?
मैम बोलीं,|अच्छा? तो ज़रा|आखिरी जवाब पढ़ना।/Ma'am bolin,|Achha? Toh zara|aakhri jawaab padhna.
गोलू की कॉपी में|लिखा था,|ये सवाल नहीं आता।/Golu ki copy mein|likha tha,|ye sawaal nahi aata.
और चिंटू की कॉपी में|लिखा था,|मुझे भी नहीं आता।/Aur Chintu ki copy mein|likha tha,|mujhe bhi nahi aata!
चिंटू ने|गोलू को देखा।|तेरा होमवर्क किसने किया?/Chintu ne|Golu ko dekha.|Tera homework kisne kiya?
गोलू बोला,|मेरे पापा ने।|क्यों?/Golu bola,|Mere Papa ne.|Kyun?
अब समझ आया!|दोनों के पापा|एक ही ऑफिस में,/Ab samajh aaya!|Dono ke Papa|ek hi office mein,
एक ही टेबल पर|बैठते थे।/ek hi table par|baithte the.
उसी शाम|बॉस को एक चिट्ठी मिली।/Usi shaam|boss ko ek chitthi mili.
आदरणीय सर,|कृपया मेरे पापा की सीट|बदल दीजिए।/Aadarniya Sir,|please mere Papa ki seat|badal dijiye.
गोलू के पापा के साथ|बैठकर ये पढ़ते कम हैं,|नकल ज़्यादा करते हैं।/Golu ke Papa ke saath|baithkar ye padhte kam hain,|nakal zyada karte hain.
नीचे दस्तख़त थे,|आपका आज्ञाकारी छात्र,|चिंटू।/Neeche sign tha,|aapka aagyakaari chhaatra,|Chintu.
बॉस ने दोनों को बुलाया।|और बोले,/Boss ne dono ko bulaya.|Aur bole,
कल ऑफिस में|अपने मम्मी पापा को|लेकर आना!/Kal office mein|apne mummy papa ko|lekar aana!"""
pairs=[line.split('/') for line in lines.splitlines()]
async def speak():
    text=' '.join(h.replace('|',' ') for h,r in pairs)
    voice=edge_tts.Communicate(text,'hi-IN-MadhurNeural',rate='+9%',boundary='WordBoundary')
    words=[]
    data=bytearray()
    async for part in voice.stream():
        if part['type']=='audio':data.extend(part['data'])
        if part['type']=='WordBoundary':words.append([part['offset']/1e7,part['duration']/1e7,part['text']])
    print(len(words),len(text.split()),words[-1])
    (folder/'voice.mp3').write_bytes(data)
    (folder/'words.json').write_text(json.dumps(words,ensure_ascii=False),encoding='utf8')
if __name__=='__main__':asyncio.run(speak())
