import os,sys,urllib.request,subprocess,tempfile
URL='https://github.com/google/fonts/raw/main/ofl/cairo/Cairo%5Bslnt%2Cwght%5D.ttf'
OUT='fonts'
RANGES={
 'arabic':'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F,U+0660-0669,U+066A-066C,U+06F0-06F9',
 'latin':'U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2013-2014,U+2018-201E,U+2022,U+2026,U+20AC,U+2212,U+00B7'
}
CSSR={
 'arabic':'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F',
 'latin':'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212'
}
os.makedirs(OUT,exist_ok=True)
tmp=os.path.join(tempfile.gettempdir(),'Cairo.ttf')
urllib.request.urlretrieve(URL,tmp)
css=[]
for name,rng in RANGES.items():
    dst=os.path.join(OUT,f'cairo-{name}.woff2')
    subprocess.check_call(['pyftsubset',tmp,f'--unicodes={rng}','--flavor=woff2','--layout-features=*',f'--output-file={dst}'])
    css.append('@font-face{font-family:"Cairo";font-style:normal;font-weight:200 1000;font-display:swap;src:url(../fonts/cairo-%s.woff2) format("woff2");unicode-range:%s}'%(name,CSSR[name]))
open('css/fonts.css','w',encoding='utf8').write('@layer base{\n'+'\n'.join(css)+'\n}\n')
print('done')
